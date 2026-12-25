(function (global) {
  'use strict';

  // 4x4 Ordered Bayer Matrix for authentic 16-bit pixel glow & sky dithering
  const BAYER4 = [
    [0, 8, 2, 10],
    [12, 4, 14, 6],
    [3, 11, 1, 9],
    [15, 7, 13, 5]
  ];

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

  function hexToRgb(hex) {
    const clean = hex.replace('#', '');
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16)
    };
  }

  class PixelTilesetAtlas {
    constructor() {
      this.tiles = {};
      this.props = {};
      this.glows = {};
      this.gearFrames = {};

      this.buildTiles();
      this.buildProps();
      this.buildGlows();
      this.buildQuantizedGears();
    }

    // =======================================================================
    // 16x16 & MULTI-TILE 16-BIT PLATFORM TILESETS
    // =======================================================================
    buildTiles() {
      // 1. Workshop Oak Floorboard Top (16x16) & Subfloor Body (16x16)
      {
        const { c, ctx } = makeCanvas(16, 16);
        // Base wood
        ctx.fillStyle = '#4c2b15';
        ctx.fillRect(0, 0, 16, 16);
        // Top beveled oak plank surface (6px)
        ctx.fillStyle = '#9a613a';
        ctx.fillRect(0, 0, 16, 1);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(0, 1, 16, 4);
        ctx.fillStyle = '#5f351a';
        ctx.fillRect(0, 5, 16, 1);
        // Subtle wood grain & brass nail pegs
        ctx.fillStyle = '#8b532e';
        ctx.fillRect(2, 2, 5, 1);
        ctx.fillRect(9, 3, 4, 1);
        ctx.fillStyle = '#2d170c';
        ctx.fillRect(0, 0, 1, 6);
        ctx.fillRect(1, 2, 1, 1);
        ctx.fillRect(14, 2, 1, 1);
        // Shadow under lip & lower paneling
        ctx.fillStyle = '#2d170c';
        ctx.fillRect(0, 6, 16, 2);
        ctx.fillStyle = '#3b2112';
        ctx.fillRect(0, 8, 16, 8);
        ctx.fillStyle = '#4f2d19';
        ctx.fillRect(1, 9, 14, 5);
        ctx.fillStyle = '#2d170c';
        ctx.fillRect(0, 8, 1, 8);
        this.tiles.wood_top = c;

        const b = makeCanvas(16, 16);
        b.ctx.fillStyle = '#2b160c';
        b.ctx.fillRect(0, 0, 16, 16);
        b.ctx.fillStyle = '#3d2212';
        b.ctx.fillRect(1, 1, 14, 6);
        b.ctx.fillRect(0, 9, 7, 6);
        b.ctx.fillRect(9, 9, 7, 6);
        b.ctx.fillStyle = '#4c2b17';
        b.ctx.fillRect(2, 2, 10, 1);
        b.ctx.fillRect(10, 10, 4, 1);
        this.tiles.wood_body = b.c;
      }

      // 2. Workshop Wooden Shelf (16x10)
      {
        const { c, ctx } = makeCanvas(16, 10);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(0, 0, 16, 10);
        ctx.fillStyle = '#ffd659'; // brass top trim
        ctx.fillRect(0, 1, 16, 1);
        ctx.fillStyle = '#9a613a';
        ctx.fillRect(0, 2, 16, 2);
        ctx.fillStyle = '#6b3e20';
        ctx.fillRect(0, 4, 16, 3);
        ctx.fillStyle = '#432412';
        ctx.fillRect(0, 7, 16, 2);
        ctx.fillStyle = '#d99b26'; // brass studs
        ctx.fillRect(3, 5, 2, 1);
        ctx.fillRect(11, 5, 2, 1);
        this.tiles.shelf = c;
      }

      // 3. Snowy Street Top (16x16) & Winter Cobblestone Body (16x16)
      {
        const { c, ctx } = makeCanvas(16, 16);
        // Stone backing
        ctx.fillStyle = '#152245';
        ctx.fillRect(0, 4, 16, 12);
        // Cobblestones under snow
        ctx.fillStyle = '#223463';
        ctx.fillRect(1, 9, 6, 5);
        ctx.fillRect(9, 9, 6, 5);
        ctx.fillStyle = '#2f457d';
        ctx.fillRect(1, 9, 5, 1);
        ctx.fillRect(9, 9, 5, 1);
        ctx.fillStyle = '#0b1229';
        ctx.fillRect(0, 14, 16, 2);
        ctx.fillRect(7, 8, 2, 7);
        // Fluffy scalloped snow blanket on top!
        const snowDepth = [6, 7, 7, 6, 5, 6, 7, 8, 7, 6, 5, 5, 6, 7, 6, 5];
        for (let x = 0; x < 16; x++) {
          const d = snowDepth[x];
          ctx.fillStyle = '#0b1229';
          ctx.fillRect(x, d + 1, 1, 1); // crisp pixel drop shadow
          ctx.fillStyle = '#9bb4db';
          ctx.fillRect(x, d - 1, 1, 2); // cool snow shadow
          ctx.fillStyle = '#dce8fb';
          ctx.fillRect(x, 2, 1, Math.max(1, d - 3));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, 0, 1, 2); // gleaming top rim
        }
        // Subtle blue-white snow glint
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(4, 2, 1, 1);
        ctx.fillRect(12, 3, 1, 1);
        this.tiles.snow_top = c;

        const b = makeCanvas(16, 16);
        b.ctx.fillStyle = '#0c132b';
        b.ctx.fillRect(0, 0, 16, 16);
        b.ctx.fillStyle = '#19284f';
        b.ctx.fillRect(0, 1, 7, 6);
        b.ctx.fillRect(8, 1, 7, 6);
        b.ctx.fillRect(4, 9, 7, 6);
        b.ctx.fillRect(12, 9, 4, 6);
        b.ctx.fillRect(0, 9, 3, 6);
        b.ctx.fillStyle = '#273c70';
        b.ctx.fillRect(1, 2, 5, 2);
        b.ctx.fillRect(9, 2, 5, 2);
        b.ctx.fillRect(5, 10, 5, 2);
        this.tiles.snow_body = b.c;
      }

      // 4. Old Bazaar Warm Cobble Top (16x16) & Body (16x16)
      {
        const { c, ctx } = makeCanvas(16, 16);
        ctx.fillStyle = '#12182e';
        ctx.fillRect(0, 0, 16, 16);
        // Warm granite bazaar flagstones
        ctx.fillStyle = '#313d61';
        ctx.fillRect(0, 3, 7, 5);
        ctx.fillRect(8, 3, 7, 5);
        ctx.fillRect(3, 10, 8, 5);
        ctx.fillRect(12, 10, 4, 5);
        ctx.fillRect(0, 10, 2, 5);
        ctx.fillStyle = '#475782';
        ctx.fillRect(1, 3, 5, 1);
        ctx.fillRect(9, 3, 5, 1);
        ctx.fillRect(4, 10, 6, 1);
        // Frost/snow dusting across top edge
        const dust = [3, 4, 3, 2, 3, 4, 3, 2, 2, 3, 4, 4, 3, 2, 3, 3];
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = '#a8bddb';
          ctx.fillRect(x, dust[x] - 1, 1, 1);
          ctx.fillStyle = '#eef4ff';
          ctx.fillRect(x, 0, 1, Math.max(1, dust[x] - 1));
        }
        this.tiles.cobble_top = c;

        const b = makeCanvas(16, 16);
        b.ctx.fillStyle = '#0f1426';
        b.ctx.fillRect(0, 0, 16, 16);
        b.ctx.fillStyle = '#222b47';
        b.ctx.fillRect(1, 1, 6, 6);
        b.ctx.fillRect(9, 1, 6, 6);
        b.ctx.fillRect(4, 9, 7, 6);
        b.ctx.fillRect(12, 9, 4, 6);
        b.ctx.fillRect(0, 9, 3, 6);
        b.ctx.fillStyle = '#303c5e';
        b.ctx.fillRect(2, 2, 4, 1);
        b.ctx.fillRect(10, 2, 4, 1);
        this.tiles.cobble_body = b.c;
      }

      // 5. Festive Striped Bazaar Awning (24x12)
      {
        const { c, ctx } = makeCanvas(24, 12);
        // Red & cream vertical stripes
        for (let s = 0; s < 2; s++) {
          const sx = s * 12;
          // Crimson stripe (6px)
          ctx.fillStyle = '#d63644';
          ctx.fillRect(sx, 2, 6, 8);
          ctx.fillStyle = '#ff7482';
          ctx.fillRect(sx + 1, 3, 2, 6);
          ctx.fillStyle = '#941c2c';
          ctx.fillRect(sx + 5, 2, 1, 8);
          // Cream stripe (6px)
          ctx.fillStyle = '#fff6dc';
          ctx.fillRect(sx + 6, 2, 6, 8);
          ctx.fillStyle = '#e3cfa5';
          ctx.fillRect(sx + 11, 2, 1, 8);
          // Scalloped fringe bottom
          ctx.fillStyle = '#941c2c';
          ctx.fillRect(sx + 1, 10, 4, 1);
          ctx.fillStyle = '#d4bc8c';
          ctx.fillRect(sx + 7, 10, 4, 1);
          // Tiny festive gold fairy bulb
          ctx.fillStyle = '#ffd659';
          ctx.fillRect(sx + 3, 11, 1, 1);
          ctx.fillRect(sx + 9, 11, 1, 1);
        }
        // Thick snow blanket resting atop awning
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 24, 2);
        ctx.fillStyle = '#b8cae6';
        ctx.fillRect(0, 2, 24, 1);
        this.tiles.awning = c;
      }

      // 6. Snowy Gothic Slate Roof (16x16 top & body)
      {
        const { c, ctx } = makeCanvas(16, 16);
        ctx.fillStyle = '#121d3d';
        ctx.fillRect(0, 4, 16, 12);
        // Overlapping scalloped slate roof shingles
        ctx.fillStyle = '#1f305e';
        ctx.fillRect(0, 8, 7, 6);
        ctx.fillRect(8, 8, 7, 6);
        ctx.fillStyle = '#2d437d';
        ctx.fillRect(1, 8, 5, 2);
        ctx.fillRect(9, 8, 5, 2);
        ctx.fillStyle = '#090f24';
        ctx.fillRect(0, 14, 16, 2);
        ctx.fillRect(7, 8, 1, 7);
        ctx.fillRect(15, 8, 1, 7);
        // Deep fluffy snow drift along roof ridge
        const drift = [7, 8, 8, 7, 6, 6, 7, 8, 9, 8, 7, 6, 6, 7, 8, 7];
        for (let x = 0; x < 16; x++) {
          const d = drift[x];
          ctx.fillStyle = '#0a1024';
          ctx.fillRect(x, d, 1, 1);
          ctx.fillStyle = '#9bb4db';
          ctx.fillRect(x, d - 2, 1, 2);
          ctx.fillStyle = '#e4eeff';
          ctx.fillRect(x, 2, 1, Math.max(1, d - 4));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(x, 0, 1, 2);
        }
        this.tiles.roof_snow_top = c;

        const b = makeCanvas(16, 16);
        b.ctx.fillStyle = '#0c142c';
        b.ctx.fillRect(0, 0, 16, 16);
        // Diamond/scalloped slate shingles
        b.ctx.fillStyle = '#18264d';
        b.ctx.fillRect(0, 0, 7, 7);
        b.ctx.fillRect(8, 0, 7, 7);
        b.ctx.fillRect(4, 8, 7, 7);
        b.ctx.fillRect(12, 8, 4, 7);
        b.ctx.fillRect(0, 8, 3, 7);
        b.ctx.fillStyle = '#25386b';
        b.ctx.fillRect(1, 1, 5, 2);
        b.ctx.fillRect(9, 1, 5, 2);
        b.ctx.fillRect(5, 9, 5, 2);
        this.tiles.roof_snow_body = b.c;
      }

      // 7. Glazed Icy Rooftop (16x16 top) + Hanging Pixel Icicle Strip (32x10)
      {
        const { c, ctx } = makeCanvas(16, 16);
        // Frosted slate underside
        ctx.fillStyle = '#112244';
        ctx.fillRect(0, 8, 16, 8);
        ctx.fillStyle = '#1e3a68';
        ctx.fillRect(1, 9, 6, 5);
        ctx.fillRect(9, 9, 6, 5);
        // Translucent 16-bit crystal ice cap
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 6, 16, 3);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 2, 16, 5);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(0, 1, 16, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, 16, 1);
        // Diagonal crystal facets
        ctx.fillStyle = '#e0f2fe';
        for (let k = 0; k < 5; k++) {
          ctx.fillRect(2 + k, 6 - k, 2, 1);
          ctx.fillRect(10 + k, 6 - k, 1, 1);
        }
        ctx.fillStyle = '#0369a1';
        ctx.fillRect(0, 8, 16, 1);
        this.tiles.roof_ice_top = c;

        // Multi-length crystalline pixel icicles
        const ic = makeCanvas(32, 10);
        const heights = [6, 3, 8, 4, 5, 9, 3, 6];
        heights.forEach((ih, idx) => {
          const ix = idx * 4 + 1;
          ic.ctx.fillStyle = '#0284c7';
          ic.ctx.fillRect(ix, 0, 3, Math.max(2, ih - 2));
          ic.ctx.fillStyle = '#7dd3fc';
          ic.ctx.fillRect(ix, 0, 2, Math.max(2, ih - 2));
          ic.ctx.fillStyle = '#e0f2fe';
          ic.ctx.fillRect(ix, 0, 1, Math.max(1, ih - 3));
          ic.ctx.fillStyle = '#bae6fd';
          ic.ctx.fillRect(ix + 1, ih - 2, 1, 2);
        });
        this.tiles.icicles = ic.c;
      }

      // 8. Grand Clocktower Stone Floor (16x16 top & body)
      {
        const { c, ctx } = makeCanvas(16, 16);
        ctx.fillStyle = '#0f1428';
        ctx.fillRect(0, 0, 16, 16);
        // Carved stone + brass trim lip
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(0, 0, 16, 1);
        ctx.fillStyle = '#b57b24';
        ctx.fillRect(0, 1, 16, 2);
        ctx.fillStyle = '#2b365c';
        ctx.fillRect(0, 3, 15, 5);
        ctx.fillStyle = '#3c4b7a';
        ctx.fillRect(1, 4, 13, 1);
        ctx.fillStyle = '#202947';
        ctx.fillRect(0, 9, 7, 6);
        ctx.fillRect(8, 9, 7, 6);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(4, 1, 1, 1);
        ctx.fillRect(12, 1, 1, 1);
        this.tiles.tower_stone_top = c;

        const b = makeCanvas(16, 16);
        b.ctx.fillStyle = '#0c1021';
        b.ctx.fillRect(0, 0, 16, 16);
        b.ctx.fillStyle = '#1d2540';
        b.ctx.fillRect(1, 1, 14, 6);
        b.ctx.fillRect(0, 9, 7, 6);
        b.ctx.fillRect(9, 9, 7, 6);
        b.ctx.fillStyle = '#2c375c';
        b.ctx.fillRect(2, 2, 12, 1);
        b.ctx.fillRect(10, 10, 5, 1);
        this.tiles.tower_stone_body = b.c;
      }

      // 9. Clocktower Brass Girder Beam (16x10)
      {
        const { c, ctx } = makeCanvas(16, 10);
        ctx.fillStyle = '#1c1208';
        ctx.fillRect(0, 0, 16, 10);
        // Top & bottom brass rails
        ctx.fillStyle = '#fff4b8';
        ctx.fillRect(0, 0, 16, 1);
        ctx.fillStyle = '#d99b26';
        ctx.fillRect(0, 1, 16, 2);
        ctx.fillStyle = '#b5630a';
        ctx.fillRect(0, 7, 16, 2);
        ctx.fillStyle = '#5c340b';
        ctx.fillRect(0, 9, 16, 1);
        // Recessed diagonal lattice truss
        ctx.fillStyle = '#7a4b14';
        for (let k = 0; k < 4; k++) {
          ctx.fillRect(2 + k, 3 + k, 2, 1);
          ctx.fillRect(12 - k, 3 + k, 2, 1);
        }
        // Bright rivets
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(1, 1, 1, 1);
        ctx.fillRect(8, 1, 1, 1);
        ctx.fillRect(1, 7, 1, 1);
        ctx.fillRect(8, 7, 1, 1);
        this.tiles.brass_beam = c;
      }

      // 10. Fragile Cracking Ice Platform Tiles (intact, crack1, crack2) — 16x12
      for (let stage = 0; stage < 3; stage++) {
        const { c, ctx } = makeCanvas(16, 12);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(0, 0, 16, 12);
        ctx.fillStyle = '#0284c7';
        ctx.fillRect(0, 1, 16, 10);
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(0, 1, 16, 6);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(0, 1, 16, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(2, 1, 5, 1);
        ctx.fillRect(10, 1, 3, 1);
        // Crystal fracture lines deepen as Mila stands on fragile ice!
        if (stage >= 1) {
          ctx.fillStyle = '#0c1938';
          ctx.fillRect(4, 2, 1, 3);
          ctx.fillRect(5, 5, 2, 1);
          ctx.fillRect(11, 3, 1, 4);
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(5, 2, 1, 2);
        }
        if (stage >= 2) {
          ctx.fillStyle = '#090d1e';
          ctx.fillRect(2, 6, 4, 2);
          ctx.fillRect(6, 5, 2, 5);
          ctx.fillRect(10, 6, 4, 2);
          ctx.fillRect(12, 2, 1, 8);
          ctx.fillStyle = '#e0f2fe';
          ctx.fillRect(7, 4, 1, 4);
        }
        this.tiles['fragile_ice' + stage] = c;
      }
    }

    // =======================================================================
    // PRE-BAKED DETAILED 16-BIT PIXEL PROPS
    // =======================================================================
    buildProps() {
      // 1. Snow-Topped Wooden Crate (28x26)
      {
        const { c, ctx } = makeCanvas(28, 26);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        px(0, 2, 28, 24, '#090d1e');
        px(1, 3, 26, 22, '#6b4022');
        // Outer wood frame
        px(1, 3, 26, 3, '#9a613a');
        px(1, 22, 26, 3, '#4c2b15');
        px(1, 3, 3, 22, '#844e2b');
        px(24, 3, 3, 22, '#4c2b15');
        // Recessed horizontal planks
        px(4, 6, 20, 16, '#59331a');
        px(4, 11, 20, 1, '#361d0e');
        px(4, 16, 20, 1, '#361d0e');
        // Diagonal brace
        for (let i = 0; i < 16; i++) {
          px(5 + i, 6 + i, 3, 1, '#8c5530');
          px(5 + i, 7 + i, 1, 1, '#361d0e');
        }
        // Iron corner rivets
        [[2, 4], [25, 4], [2, 23], [25, 23]].forEach(([rx, ry]) => px(rx, ry, 1, 1, '#cbd5e1'));
        // Fluffy snow drift cap on top
        px(0, 0, 28, 2, '#ffffff');
        px(0, 2, 28, 2, '#d8e6fb');
        px(2, 4, 6, 1, '#9bb4db');
        px(16, 4, 9, 1, '#9bb4db');
        this.props.crate = c;
      }

      // 2. Banded Oak Winter Barrel (28x26)
      {
        const { c, ctx } = makeCanvas(28, 26);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        px(3, 2, 22, 24, '#090d1e');
        px(1, 6, 26, 16, '#090d1e');
        // Curved staves
        px(4, 3, 20, 22, '#6b4022');
        px(2, 7, 24, 14, '#6b4022');
        px(5, 4, 4, 20, '#9a613a'); // left highlight stave
        px(10, 4, 4, 20, '#844e2b');
        px(19, 4, 5, 20, '#4c2b15'); // right shadow stave
        // Stave seams
        [9, 14, 19].forEach((sx) => px(sx, 4, 1, 20, '#361d0e'));
        // Two riveted dark iron hoops
        px(2, 7, 24, 3, '#334155');
        px(2, 7, 24, 1, '#64748b');
        px(2, 18, 24, 3, '#334155');
        px(2, 18, 24, 1, '#64748b');
        [5, 13, 21].forEach((rx) => {
          px(rx, 8, 1, 1, '#e2e8f0');
          px(rx, 19, 1, 1, '#e2e8f0');
        });
        // Snow lid
        px(3, 0, 22, 2, '#ffffff');
        px(2, 2, 24, 2, '#d8e6fb');
        px(5, 4, 14, 1, '#9bb4db');
        this.props.barrel = c;
      }

      // 3. Rooftop Brick Chimney (32x30)
      {
        const { c, ctx } = makeCanvas(32, 30);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        // Twin clay chimney pots at top
        px(6, 0, 7, 6, '#090d1e');
        px(7, 1, 5, 5, '#9a4332');
        px(7, 1, 2, 4, '#c45b45');
        px(19, 0, 7, 6, '#090d1e');
        px(20, 1, 5, 5, '#9a4332');
        px(20, 1, 2, 4, '#c45b45');
        // Stone crown collar
        px(0, 5, 32, 5, '#090d1e');
        px(1, 6, 30, 3, '#475569');
        px(1, 6, 30, 1, '#94a3b8');
        // Brick shaft
        px(2, 10, 28, 20, '#090d1e');
        px(3, 10, 26, 20, '#3a1a1c'); // mortar
        for (let row = 0; row < 4; row++) {
          const by = 11 + row * 5;
          const off = row % 2 === 0 ? 0 : 4;
          for (let bx = 3 - off; bx < 28; bx += 8) {
            const x0 = Math.max(3, bx);
            const bw = Math.min(7, 29 - x0);
            if (bw > 1) {
              px(x0, by, bw, 4, (bx + row) % 3 === 0 ? '#853835' : '#6e2c2c');
              px(x0, by, bw, 1, '#a64d44');
            }
          }
        }
        // Thick winter snow crest on collar
        px(0, 4, 32, 2, '#ffffff');
        px(1, 6, 12, 2, '#dce8fb');
        px(18, 6, 13, 2, '#dce8fb');
        this.props.chimney = c;
      }

      // 4. Ornate Victorian Street Lanterns (22x58): unlit + 4 lit flicker frames
      const buildLantern = (lit, frame) => {
        const { c, ctx } = makeCanvas(22, 58);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        // Cast-iron decorative base
        px(5, 52, 12, 6, '#090d1e');
        px(6, 53, 10, 4, '#1e293b');
        px(7, 50, 8, 3, '#334155');
        px(7, 53, 2, 4, '#475569');
        // Fluted iron post
        px(8, 21, 6, 30, '#090d1e');
        px(9, 21, 4, 30, '#26334a');
        px(9, 21, 1, 30, '#475569');
        // Ornate scrolled iron cross-bar under glass
        px(3, 20, 16, 3, '#090d1e');
        px(4, 21, 14, 1, '#475569');
        px(4, 23, 2, 2, '#334155');
        px(16, 23, 2, 2, '#334155');
        // Glass lantern housing
        px(4, 7, 14, 14, '#090d1e');
        if (lit) {
          px(5, 8, 12, 12, '#f59e0b');
          px(6, 9, 10, 10, '#ffd659');
          // Dancing 4-frame inner candle flame
          const fx = frame === 1 ? 10 : frame === 3 ? 11 : 10;
          const fh = frame % 2 === 0 ? 6 : 5;
          px(9, 17, 4, 2, '#fff5bf');
          px(fx, 16 - fh, 2, fh, '#ffffff');
          px(fx - 1, 17 - fh, 4, fh - 1, '#fff5bf');
          px(fx, 17 - fh, 2, fh - 2, '#ffffff');
        } else {
          px(5, 8, 12, 12, '#131d38');
          px(6, 9, 3, 8, '#233563'); // cold frost reflection
          px(10, 16, 2, 3, '#475569'); // unlit wick
        }
        // Lead mullions on lantern glass
        px(5, 8, 1, 12, '#334155');
        px(16, 8, 1, 12, '#334155');
        px(10, 8, 2, 12, lit ? '#b5630a' : '#1e293b');
        // Peaked gothic hood + snow cap + brass spire
        px(2, 5, 18, 3, '#090d1e');
        px(3, 6, 16, 1, '#334155');
        px(5, 3, 12, 3, '#1e293b');
        px(8, 1, 6, 2, '#334155');
        px(10, 0, 2, 2, '#ffd659'); // brass finial
        // Snow dusting on hood
        px(4, 4, 14, 1, '#ffffff');
        px(6, 3, 10, 1, '#dce8fb');
        return c;
      };
      this.props.lantern_unlit = buildLantern(false, 0);
      for (let i = 0; i < 4; i++) {
        this.props['lantern_lit' + i] = buildLantern(true, i);
      }

      // 5. Ornate Gothic Exit Door (38x54): locked + 2 unlocked frames
      const buildDoor = (open, frame) => {
        const { c, ctx } = makeCanvas(38, 54);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        // Stone archway frame
        px(2, 10, 34, 44, '#090d1e');
        px(5, 6, 28, 8, '#090d1e');
        px(9, 3, 20, 6, '#090d1e');
        px(3, 11, 32, 43, '#334155');
        px(6, 7, 26, 8, '#475569');
        px(10, 4, 18, 6, '#64748b');
        // Snow perched on arch stone
        px(9, 2, 20, 2, '#ffffff');
        px(5, 5, 6, 2, '#dce8fb');
        px(27, 5, 6, 2, '#dce8fb');
        // Inner doorway
        if (open) {
          const c1 = frame === 0 ? '#ffd659' : '#fff4b8';
          const c2 = frame === 0 ? '#f59e0b' : '#ffd659';
          px(7, 12, 24, 42, c2);
          px(9, 10, 20, 44, c1);
          px(12, 14, 14, 38, '#fffbe0');
          // Subtle warm doorway threshold highlight
          px(7, 51, 24, 3, '#ffd659');
        } else {
          // Closed oak studded doors
          px(7, 12, 24, 42, '#3b2112');
          px(9, 9, 20, 45, '#59331a');
          // Planks & iron bands
          [13, 19, 25].forEach((sx) => px(sx, 10, 1, 44, '#2d170c'));
          px(7, 22, 24, 3, '#1e293b');
          px(7, 40, 24, 3, '#1e293b');
          // Brass ring handles
          px(15, 31, 3, 3, '#d99b26');
          px(20, 31, 3, 3, '#d99b26');
          px(16, 32, 1, 1, '#3b2112');
          px(21, 32, 1, 1, '#3b2112');
          // Frozen keyhole
          px(18, 35, 2, 3, '#38bdf8');
        }
        return c;
      };
      this.props.door_locked = buildDoor(false, 0);
      this.props.door_open0 = buildDoor(true, 0);
      this.props.door_open1 = buildDoor(true, 1);

      // 6. Ornate Clockwork Puzzle Terminal Pedestals (32x34)
      const buildTerminal = (solved, isHeart) => {
        const { c, ctx } = makeCanvas(32, 34);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        if (isHeart) {
          // Grand Clocktower Heart Escapement Altar
          px(2, 28, 28, 6, '#090d1e');
          px(3, 29, 26, 4, '#334155');
          px(4, 29, 24, 1, '#ffd659');
          px(5, 6, 22, 24, '#090d1e');
          px(6, 7, 20, 22, solved ? '#78350f' : '#1e293b');
          // Golden wings & bezel
          px(2, 10, 4, 12, '#d99b26');
          px(26, 10, 4, 12, '#d99b26');
          px(3, 11, 2, 9, '#ffd659');
          px(27, 11, 2, 9, '#ffd659');
          px(7, 8, 18, 2, '#ffd659');
          px(7, 26, 18, 2, '#b5630a');
          px(9, 11, 14, 14, solved ? '#ffd659' : '#0f172a');
        } else {
          // Standard Victorian Brass Mechanism Console
          px(3, 29, 26, 5, '#090d1e');
          px(4, 30, 24, 3, '#3b2112');
          px(5, 5, 22, 26, '#090d1e');
          px(6, 6, 20, 24, solved ? '#6e3a12' : '#24304d');
          px(6, 6, 20, 2, solved ? '#ffd659' : '#64748b');
          px(8, 9, 16, 16, '#0d1428');
          // Corner rivets
          [[7, 7], [24, 7], [7, 27], [24, 27]].forEach(([rx, ry]) =>
            px(rx, ry, 1, 1, solved ? '#fff5bf' : '#cbd5e1')
          );
        }
        return c;
      };
      this.props.terminal_idle = buildTerminal(false, false);
      this.props.terminal_solved = buildTerminal(true, false);
      this.props.terminal_heart_idle = buildTerminal(false, true);
      this.props.terminal_heart_solved = buildTerminal(true, true);

      // 7. Falling Glacial Ice Block Hazard (18x22)
      {
        const { c, ctx } = makeCanvas(18, 22);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        px(1, 0, 16, 13, '#090d1e');
        px(3, 12, 12, 5, '#090d1e');
        px(6, 16, 6, 4, '#090d1e');
        px(8, 19, 2, 3, '#090d1e');
        // Crystal ice facets
        px(2, 1, 14, 11, '#38bdf8');
        px(4, 12, 10, 4, '#0284c7');
        px(7, 16, 4, 3, '#38bdf8');
        px(8, 19, 2, 2, '#bae6fd');
        // Bright specular ridge & white snow rim
        px(2, 1, 14, 2, '#ffffff');
        px(3, 3, 5, 7, '#bae6fd');
        px(4, 4, 2, 5, '#e0f2fe');
        px(12, 4, 3, 7, '#0369a1');
        this.props.falling_ice = c;
      }

      // 8. Pressurized Brass Steam Vent Nozzle (18x12)
      {
        const { c, ctx } = makeCanvas(18, 12);
        const px = (x, y, w, h, col) => {
          ctx.fillStyle = col;
          ctx.fillRect(x, y, w, h);
        };
        px(1, 4, 16, 8, '#090d1e');
        px(2, 5, 14, 6, '#784c14');
        px(2, 5, 14, 2, '#d99b26');
        px(4, 1, 10, 5, '#090d1e');
        px(5, 2, 8, 4, '#b5630a');
        px(6, 2, 6, 1, '#ffd659');
        px(3, 7, 2, 2, '#fff5bf');
        px(13, 7, 2, 2, '#fff5bf');
        this.props.steam_vent = c;
      }
    }

    // =======================================================================
    // PRE-BAKED BAYER-DITHERED PIXEL GLOW STAMPS (Ultra-fast & 100% 16-bit!)
    // =======================================================================
    buildGlows() {
      const specs = [
        { key: 'amber_sm', r: 22, hex: '#f59e0b', maxA: 0.34 },
        { key: 'amber_md', r: 40, hex: '#f59e0b', maxA: 0.38 },
        { key: 'amber_lg', r: 64, hex: '#f59e0b', maxA: 0.36 },
        { key: 'gold_sm', r: 20, hex: '#ffd659', maxA: 0.36 },
        { key: 'gold_md', r: 44, hex: '#ffd659', maxA: 0.42 },
        { key: 'gold_xl', r: 84, hex: '#ffd659', maxA: 0.38 },
        { key: 'ice_sm', r: 24, hex: '#38bdf8', maxA: 0.28 },
        { key: 'lunar', r: 36, hex: '#dbeafe', maxA: 0.22 }
      ];

      specs.forEach(({ key, r, hex, maxA }) => {
        const dim = r * 2;
        const { c, ctx } = makeCanvas(dim, dim);
        const rgb = hexToRgb(hex);
        const img = ctx.createImageData(dim, dim);
        const data = img.data;

        for (let y = 0; y < dim; y++) {
          for (let x = 0; x < dim; x++) {
            const dx = x - r + 0.5;
            const dy = y - r + 0.5;
            const norm = Math.hypot(dx, dy) / r;
            if (norm >= 1) continue;

            // Smooth falloff quantized into 4 crisp ordered-dither light bands!
            const strength = (1 - norm) * (1 - norm);
            const bayerThreshold = (BAYER4[y & 3][x & 3] + 0.5) / 16;

            let alpha = 0;
            if (strength > 0.55) {
              alpha = maxA;
            } else if (strength > 0.28) {
              alpha = strength > bayerThreshold * 0.58 ? maxA * 0.65 : maxA * 0.22;
            } else if (strength > bayerThreshold * 0.38) {
              alpha = maxA * 0.4;
            }

            if (alpha > 0) {
              const idx = (y * dim + x) * 4;
              data[idx] = rgb.r;
              data[idx + 1] = rgb.g;
              data[idx + 2] = rgb.b;
              data[idx + 3] = Math.round(alpha * 255);
            }
          }
        }
        ctx.putImageData(img, 0, 0);
        this.glows[key] = c;
      });
    }

    // =======================================================================
    // PRE-BAKED QUANTIZED PIXEL GEAR STAMPS (8 crisp frames, ZERO blurry rotate!)
    // =======================================================================
    buildQuantizedGears() {
      const configs = {
        xs: { radius: 8, teeth: 6, fill: '#d99b26', hi: '#fff4b8', sh: '#8c5614' },
        sm: { radius: 14, teeth: 8, fill: '#d99b26', hi: '#ffd659', sh: '#8c5614' },
        md: { radius: 28, teeth: 12, fill: '#9e6b21', hi: '#e3ac42', sh: '#5e3c10' },
        lg: { radius: 56, teeth: 16, fill: '#754e1a', hi: '#ba8434', sh: '#42290d' }
      };

      Object.keys(configs).forEach((sizeKey) => {
        const cfg = configs[sizeKey];
        const frames = [];
        const stepCount = 8;
        const pitch = (Math.PI * 2) / cfg.teeth;

        for (let f = 0; f < stepCount; f++) {
          const rot = (f / stepCount) * pitch;
          frames.push(this.rasterizePixelGear(cfg.radius, cfg.teeth, rot, cfg.fill, cfg.hi, cfg.sh));
        }
        this.gearFrames[sizeKey] = frames;
      });
    }

    rasterizePixelGear(radius, teeth, rotAngle, fill, hi, sh) {
      const dim = radius * 2 + 12;
      const { c, ctx } = makeCanvas(dim, dim);
      const cx = Math.floor(dim / 2);
      const cy = Math.floor(dim / 2);

      for (let py = 0; py < dim; py++) {
        for (let px = 0; px < dim; px++) {
          const dx = px - cx;
          const dy = py - cy;
          const dist = Math.hypot(dx, dy);
          const ang = (Math.atan2(dy, dx) - rotAngle + Math.PI * 8) % (Math.PI * 2);
          const toothPhase = ((ang / (Math.PI * 2)) * teeth) % 1;
          const inTooth = toothPhase < 0.46;
          const outerR = inTooth ? radius + 3 : radius - 1;
          const innerHole = Math.max(2.5, Math.floor(radius * 0.3));
          const spokeRing = Math.floor(radius * 0.68);

          if (dist <= outerR + 0.8 && dist >= innerHole - 0.8) {
            const spokeSector = (ang % (Math.PI / 2));
            const isHollow =
              radius >= 20 &&
              dist > innerHole + 3 &&
              dist < spokeRing &&
              spokeSector > 0.34 &&
              spokeSector < 1.23;

            if (!isHollow) {
              const isOutline = dist > outerR - 0.2 || dist < innerHole + 0.3;
              if (isOutline) {
                ctx.fillStyle = '#090d1e';
              } else {
                // Top-left directional 16-bit metallic bevel shading!
                const light = -dx - dy;
                const isRim = dist > outerR - 2.0 || dist < innerHole + 1.8;
                if (isRim && light > 0) ctx.fillStyle = hi;
                else if (light < -radius * 0.4) ctx.fillStyle = sh;
                else ctx.fillStyle = fill;
              }
              ctx.fillRect(px, py, 1, 1);
            }
          }
        }
      }
      return c;
    }

    getGearFrame(sizeKey, angle) {
      const frames = this.gearFrames[sizeKey] || this.gearFrames.md;
      const count = frames.length;
      // Map angle smoothly into discrete crisp pixel frames
      const norm = ((angle * 2.2) % 1 + 1) % 1;
      const idx = Math.floor(norm * count) % count;
      return frames[idx];
    }
  }

  global.CW = global.CW || {};
  global.CW.PixelTilesetAtlas = PixelTilesetAtlas;
  global.CW.BAYER4 = BAYER4;
})(window);

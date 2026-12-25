(function (global) {
  'use strict';

  class GameRenderer {
    constructor(canvas) {
      this.canvas = canvas;
      this.W = 640;
      this.H = 360;
      this.canvas.width = this.W;
      this.canvas.height = this.H;
      this.ctx = canvas.getContext('2d');
      this.enforceCrisp(this.ctx);

      // 16-bit Pixel-Stepped Directional Lantern & Trailing Darkness Buffers (4x4 integer scale)
      this.lightW = 160;
      this.lightH = 90;
      this.darkCanvas = document.createElement('canvas');
      this.darkCanvas.width = this.lightW;
      this.darkCanvas.height = this.lightH;
      this.darkCtx = this.darkCanvas.getContext('2d');
      this.enforceCrisp(this.darkCtx);
      this.darkImg = this.darkCtx.createImageData(this.lightW, this.lightH);
      for (let i = 0; i < this.darkImg.data.length; i += 4) {
        this.darkImg.data[i] = 4;
        this.darkImg.data[i + 1] = 8;
        this.darkImg.data[i + 2] = 24;
        this.darkImg.data[i + 3] = 0;
      }

      this.coneCanvas = document.createElement('canvas');
      this.coneCanvas.width = this.lightW;
      this.coneCanvas.height = this.lightH;
      this.coneCtx = this.coneCanvas.getContext('2d');
      this.enforceCrisp(this.coneCtx);
      this.coneImg = this.coneCtx.createImageData(this.lightW, this.lightH);
      this.bayer4 = [
        0 / 16,  8 / 16,  2 / 16, 10 / 16,
       12 / 16,  4 / 16, 14 / 16,  6 / 16,
        3 / 16, 11 / 16,  1 / 16,  9 / 16,
       15 / 16,  7 / 16, 13 / 16,  5 / 16
      ];
      this._lightPockets = [];

      this.sprites = new global.CW.PixelSpriteSheet();
      this.atlas = new global.CW.PixelTilesetAtlas();

      // Custom Boot-up Studio Splash Image
      this.splashImage = new Image();
      this.splashLoaded = false;
      this.splashFailed = false;
      this.splashImage.onload = () => {
        this.splashLoaded = true;
      };
      this.splashImage.onerror = () => {
        this.splashFailed = true;
      };
      this.splashImage.src = 'assets/splash.jpg';

      // 3-depth parallax falling pixel snowflakes on 640x360 grid
      this.snowflakes = [];
      for (let i = 0; i < 180; i++) {
        const layer = i % 10 === 0 ? 2 : i % 3 === 0 ? 1 : 0; // 0=far 1px, 1=mid 2px, 2=near 3x3 cross
        this.snowflakes.push({
          x: Math.random() * this.W,
          y: Math.random() * this.H,
          layer,
          size: layer === 2 ? 3 : layer === 1 ? 2 : 1,
          speedY: layer === 2 ? 30 + Math.random() * 14 : layer === 1 ? 18 + Math.random() * 12 : 10 + Math.random() * 8,
          speedX: (layer === 2 ? -10 : -5) + Math.random() * 8,
          phase: Math.random() * Math.PI * 2,
          alpha: layer === 2 ? 0.95 : layer === 1 ? 0.8 : 0.55
        });
      }

      // Pre-allocated warm brass dust & hearth ember motes (zero per-frame allocation)
      this.ambientMotes = [];
      for (let i = 0; i < 36; i++) {
        this.ambientMotes.push({
          rx: Math.random(),
          ry: Math.random(),
          phase: Math.random() * Math.PI * 2,
          speedY: 0.08 + Math.random() * 0.14,
          swayAmp: 0.03 + Math.random() * 0.06,
          swayFreq: 1.3 + Math.random() * 1.7,
          size: i % 5 === 0 ? 2 : 1,
          isEmber: i % 3 === 0
        });
      }

      // Twinkling pixel stars
      this.stars = [];
      for (let i = 0; i < 84; i++) {
        this.stars.push({
          x: Math.floor(Math.random() * this.W),
          y: Math.floor(6 + Math.random() * 172),
          kind: i % 11 === 0 ? 2 : i % 5 === 0 ? 1 : 0, // 0=dot, 1=cross, 2=golden star
          phase: Math.random() * Math.PI * 2
        });
      }

      // Pre-seeded winter village lights for high rooftop vista
      this.distantLights = [];
      for (let i = 0; i < 60; i++) {
        this.distantLights.push({
          x: Math.floor((i * 47 + 19) % 760),
          y: Math.floor(252 + ((i * 29) % 88)),
          w: i % 3 === 0 ? 3 : 2,
          h: i % 4 === 0 ? 3 : 2,
          phase: i * 0.7
        });
      }

      // Main Menu Cozy Living Winter Village Houses & Per-Window Animation States
      this.menuHouses = [
        { x: 10, w: 96, h: 88, roof: 36, seed: 0 },
        { x: 102, w: 82, h: 72, roof: 32, seed: 1 },
        { x: 178, w: 88, h: 80, roof: 34, seed: 2 },
        { x: 372, w: 88, h: 80, roof: 34, seed: 3 },
        { x: 454, w: 82, h: 70, roof: 32, seed: 4 },
        { x: 530, w: 98, h: 90, roof: 38, seed: 5 }
      ];
      this.menuWindows = this.menuHouses.map((hb, hIdx) => {
        const count = hb.h >= 78 ? 4 : 3; // index 0 = attic dormer, 1..3 = main windows
        const list = [];
        for (let i = 0; i < count; i++) {
          const startOn = (hIdx + i) % 3 !== 1;
          list.push({
            on: startOn,
            level: startOn ? 1 : 0,
            target: startOn ? 1 : 0,
            timer: 1.4 + Math.random() * 6.5,
            flickerPhase: Math.random() * Math.PI * 2,
            flickerSpeed: 3.2 + Math.random() * 4.2,
            twinklePhase: Math.random() * Math.PI * 2
          });
        }
        return list;
      });
    }

    updateMenuLights(dt) {
      let litTotal = 0;
      for (const houseWins of this.menuWindows) {
        for (const w of houseWins) {
          if (w.on) litTotal++;
        }
      }

      for (const houseWins of this.menuWindows) {
        for (const w of houseWins) {
          w.flickerPhase += dt * w.flickerSpeed;
          w.twinklePhase += dt * 4.2;
          w.timer -= dt;
          if (w.timer <= 0) {
            w.timer = 2.4 + Math.random() * 7.2;
            if (w.on && litTotal > 8) {
              w.on = false;
              litTotal--;
            } else if (!w.on) {
              w.on = true;
              litTotal++;
            }
            w.target = w.on ? 1 : 0;
          }

          const fadeSpeed = 1.25;
          if (w.level < w.target) {
            w.level = Math.min(1, w.level + fadeSpeed * dt);
          } else if (w.level > w.target) {
            w.level = Math.max(0, w.level - fadeSpeed * dt);
          }
        }
      }
    }

    enforceCrisp(ctx) {
      ctx.imageSmoothingEnabled = false;
      ctx.mozImageSmoothingEnabled = false;
      ctx.webkitImageSmoothingEnabled = false;
      ctx.msImageSmoothingEnabled = false;
    }

    getGraphicsProfile(settings) {
      const rawQ = settings && settings.quality;
      const q = rawQ === 'low' || rawQ === 'high' ? rawQ : 'normal';
      const bloomOn = q !== 'low' && (settings ? settings.bloom !== false : true);
      if (q === 'low') {
        return {
          quality: 'low',
          snowCount: 28,
          maxSnowLayer: 0,
          bloom: false,
          glowAlpha: 0,
          shadows: false,
          halos: false,
          reflections: false
        };
      }
      if (q === 'high') {
        return {
          quality: 'high',
          snowCount: 180,
          maxSnowLayer: 2,
          bloom: bloomOn,
          glowAlpha: 1.0,
          shadows: true,
          halos: true,
          reflections: true
        };
      }
      return {
        quality: 'normal',
        snowCount: 96,
        maxSnowLayer: 1,
        bloom: bloomOn,
        glowAlpha: 0.56,
        shadows: true,
        halos: false,
        reflections: false
      };
    }

    withEffectiveSettings(settings) {
      const tier = this.getGraphicsProfile(settings);
      this._activeGlowAlpha = tier.glowAlpha;
      const debug = (settings && settings.debug) || {};
      const countdown = settings && typeof settings.countdown === 'number' ? settings.countdown : null;
      return { ...(settings || {}), quality: tier.quality, bloom: tier.bloom, tier, debug, countdown };
    }

    getAtmosphereState(eff) {
      const dbg = (eff && eff.debug) || {};
      const rawTod = dbg.timeOfDay || 'auto';
      const thresh = Math.max(5, Number(dbg.dawnThreshold) || 60);
      if (rawTod === 'night' || rawTod === 'dusk' || rawTod === 'dawn' || rawTod === 'morning') {
        return {
          mode: rawTod,
          dawnBlend: rawTod === 'dawn' ? 1 : rawTod === 'morning' ? 0.55 : rawTod === 'dusk' ? 0.25 : 0
        };
      }
      const cd = eff && typeof eff.countdown === 'number' ? eff.countdown : null;
      if (cd !== null && cd <= thresh) {
        const progress = Math.max(0, Math.min(1, 1 - cd / thresh));
        return {
          mode: progress >= 0.45 ? 'dawn' : 'dusk',
          dawnBlend: progress
        };
      }
      return { mode: 'night', dawnBlend: 0 };
    }

    getSkyBandsForAtmosphere(tod, defaultBands) {
      if (!tod || tod.mode === 'night') return defaultBands;
      if (tod.mode === 'dusk') return ['#09081c', '#181336', '#2b1e48', '#4a2b4a', '#6e3a42'];
      if (tod.mode === 'dawn') return ['#0f1636', '#24234e', '#4c324e', '#8f4c46', '#e08d58'];
      if (tod.mode === 'morning') return ['#1c386e', '#2d5794', '#5082bd', '#8bb4db', '#dbeafe'];
      return defaultBands;
    }

    drawAtmosphereHorizon(ctx, tod, bottomY = 306) {
      if (!tod || tod.mode === 'night') return;
      if (tod.mode === 'dawn') {
        const alpha = (0.18 + 0.22 * (tod.dawnBlend || 1)).toFixed(2);
        ctx.fillStyle = `rgba(245, 158, 11, ${alpha})`;
        ctx.fillRect(0, Math.max(0, bottomY - 56), this.W, 24);
        ctx.fillStyle = `rgba(255, 214, 89, ${Math.min(0.45, Number(alpha) + 0.08).toFixed(2)})`;
        ctx.fillRect(0, Math.max(0, bottomY - 32), this.W, 32);
      } else if (tod.mode === 'morning') {
        ctx.fillStyle = 'rgba(224, 242, 254, 0.24)';
        ctx.fillRect(0, Math.max(0, bottomY - 68), this.W, 68);
        this.drawPixelCircle(ctx, 512, 54, 18, 'rgba(255, 245, 191, 0.85)');
        this.drawPixelCircle(ctx, 512, 54, 12, '#fff5bf');
      } else if (tod.mode === 'dusk') {
        ctx.fillStyle = 'rgba(190, 68, 96, 0.16)';
        ctx.fillRect(0, Math.max(0, bottomY - 54), this.W, 54);
      }
    }

    getAmbientConfig(settingsOrQuality) {
      const eff = typeof settingsOrQuality === 'string'
        ? this.withEffectiveSettings({ quality: settingsOrQuality })
        : (settingsOrQuality && settingsOrQuality.tier ? settingsOrQuality : this.withEffectiveSettings(settingsOrQuality));
      const tier = eff.tier || this.getGraphicsProfile(eff);
      const dbg = eff.debug || {};
      const tod = this.getAtmosphereState(eff);

      // Ease snow intensity & visibility smoothly from active midnight storm to soft Dawn / Morning flurries
      let todSnowScale = 1.0;
      let todAlphaScale = 1.0;
      let todSpeedScale = 1.0;
      if (tod.mode === 'dusk') {
        todSnowScale = 0.88 - 0.14 * (tod.dawnBlend || 0);
        todAlphaScale = 0.94;
        todSpeedScale = 0.95;
      } else if (tod.mode === 'dawn') {
        const b = tod.dawnBlend !== undefined ? tod.dawnBlend : 1;
        todSnowScale = Math.max(0.36, 0.82 - 0.46 * b);
        todAlphaScale = Math.max(0.54, 0.9 - 0.36 * b);
        todSpeedScale = 0.72;
      } else if (tod.mode === 'morning') {
        todSnowScale = 0.3;
        todAlphaScale = 0.52;
        todSpeedScale = 0.62;
      }

      const snowOn = dbg.snowEnabled !== false;
      const intensityMult = Math.max(0.2, Math.min(2.0, Number(dbg.snowIntensityMult) || 1));
      const rawCount = snowOn ? Math.round(tier.snowCount * todSnowScale * intensityMult) : 0;
      const snowCount = Math.max(0, Math.min(this.snowflakes.length, rawCount));

      const motesOn = dbg.ambientMotesEnabled !== false;
      const tierMotes = tier.quality === 'low' ? 0 : tier.quality === 'high' ? 36 : 12;
      const moteCount = motesOn ? tierMotes : 0;

      return {
        quality: tier.quality,
        maxLayer: tier.maxSnowLayer,
        snowCount,
        snowSpeedScale: todSpeedScale,
        snowAlphaScale: todAlphaScale,
        swayScale: tier.quality === 'low' ? 0.25 : tier.quality === 'high' ? 1.15 : 0.8,
        moteCount,
        tod
      };
    }

    drawPixelShadow(ctx, cx, floorY, halfW, gapCanvasY = 0) {
      if (gapCanvasY < -2 || gapCanvasY > 30) return;
      const scale = Math.max(0.35, 1 - Math.max(0, gapCanvasY) / 36);
      const w = Math.max(3, Math.round(halfW * scale));
      const alpha = (0.44 * scale).toFixed(2);
      ctx.fillStyle = `rgba(4, 7, 18, ${alpha})`;
      ctx.fillRect(Math.round(cx - w), Math.round(floorY - 1), w * 2, 2);
      if (w >= 4) {
        ctx.fillStyle = `rgba(4, 7, 18, ${(0.24 * scale).toFixed(2)})`;
        ctx.fillRect(Math.round(cx - w + 2), Math.round(floorY - 2), Math.max(2, w * 2 - 4), 1);
      }
    }

    drawFlickerAmberHalo(ctx, cx, cy, time, seed, outerKey = 'amber_md', innerKey = 'gold_sm') {
      const f = 0.72 + 0.16 * Math.sin(time * 9.3 + seed) + 0.12 * Math.cos(time * 15.1 + seed * 0.7);
      this.drawGlow(ctx, outerKey, cx, cy, f * 0.78);
      this.drawGlow(ctx, innerKey, cx, cy, f);
    }

    getReflectionFloor(level, worldX, worldBottomY, time) {
      if (!level || !level.platforms) return null;
      let best = null;
      let bestDist = Infinity;
      const REFLECTIVE_TYPES = {
        wood: true,
        snow: true,
        snow_ledge: true,
        stone: true,
        cobble: true,
        roof_ice: true,
        roof_snow: true,
        tower_stone: true,
        brass_beam: true,
        gear_plat: true,
        fragile_ice: true
      };
      for (const plat of level.platforms) {
        if (plat.broken || !REFLECTIVE_TYPES[plat.type]) continue;
        if (worldX < plat.x || worldX > plat.x + plat.w) continue;
        const py = plat.baseY !== undefined
          ? plat.baseY + Math.sin(time * (plat.speed || 1.5)) * (plat.moveY || 0)
          : plat.y;
        const dist = py - worldBottomY;
        if (dist >= -8 && dist <= 56 && dist < bestDist) {
          bestDist = dist;
          best = {
            type: plat.type,
            floorY: Math.round(py * 0.5),
            floorH: Math.max(4, Math.round(plat.h * 0.5)),
            platX: Math.round(plat.x * 0.5),
            platW: Math.round(plat.w * 0.5),
            gapCanvas: Math.max(0, Math.round(dist * 0.5))
          };
        }
      }
      return best;
    }

    drawInvertedSpriteReflection(ctx, spr, centerX, entityFeetY, floorInfo, time, seed, baseAlpha = 0.34) {
      if (!spr || !floorInfo) return;
      const gap = Math.max(0, floorInfo.floorY - entityFeetY);
      if (gap > 26 || floorInfo.floorH < 5) return;

      const distAlpha = baseAlpha * (1 - gap / 28);
      if (distAlpha <= 0.03) return;

      const clipW = Math.min(spr.width + 6, floorInfo.platW);
      const clipX = Math.max(floorInfo.platX, Math.round(centerX - clipW * 0.5));
      const clipH = Math.min(floorInfo.floorH - 1, spr.height + gap + 2);
      if (clipW <= 0 || clipH <= 1) return;

      ctx.save();
      this.enforceCrisp(ctx);
      ctx.beginPath();
      ctx.rect(clipX, floorInfo.floorY, clipW, clipH);
      ctx.clip();

      const step = 2;
      for (let sy = 0; sy < spr.height; sy += step) {
        const sliceH = Math.min(step, spr.height - sy);
        const fadeFactor = 0.45 + 0.55 * (sy / Math.max(1, spr.height));
        const alpha = distAlpha * fadeFactor;
        if (alpha <= 0.02) continue;

        const wave = Math.round(Math.sin(time * 4.4 + sy * 0.45 + seed) * 0.65);
        const dx = Math.round(centerX - spr.width * 0.5 + wave);
        const dyTop = Math.round(floorInfo.floorY + gap + (spr.height - sy));

        ctx.save();
        ctx.globalAlpha = alpha;
        ctx.translate(dx, dyTop);
        ctx.scale(1, -1);
        ctx.drawImage(spr, 0, sy, spr.width, sliceH, 0, 0, spr.width, sliceH);
        ctx.restore();
      }
      ctx.restore();
    }

    drawReflectedLightPool(ctx, cx, floorInfo, colorA, colorB, width, height, time, seed) {
      if (!floorInfo || floorInfo.floorH < 5) return;
      const clipW = Math.min(width + 6, floorInfo.platW);
      const clipX = Math.max(floorInfo.platX, Math.round(cx - clipW * 0.5));
      const maxH = Math.min(floorInfo.floorH - 2, height);
      if (maxH <= 1 || clipW <= 0) return;

      ctx.save();
      ctx.beginPath();
      ctx.rect(clipX, floorInfo.floorY, clipW, maxH);
      ctx.clip();

      const flicker = 0.78 + 0.22 * Math.sin(time * 8.4 + seed);
      for (let dy = 1; dy < maxH; dy += 2) {
        const u = dy / maxH;
        const barW = Math.max(2, Math.round(width * (1 - u * 0.62)));
        const shift = Math.round(Math.sin(time * 5.2 + dy * 0.55 + seed) * 1.1);
        ctx.globalAlpha = flicker * (0.52 * (1 - u * 0.68));
        ctx.fillStyle = dy < maxH * 0.45 ? colorA : colorB;
        ctx.fillRect(Math.round(cx - barW * 0.5 + shift), floorInfo.floorY + dy, barW, 1);
      }
      ctx.restore();
    }

    // Integer Bresenham Pixel Line (zero anti-aliased vector blur!)
    drawPixelLine(ctx, x0, y0, x1, y1, color, thickness = 1) {
      let ix0 = Math.round(x0);
      let iy0 = Math.round(y0);
      const ix1 = Math.round(x1);
      const iy1 = Math.round(y1);
      const dx = Math.abs(ix1 - ix0);
      const dy = Math.abs(iy1 - iy0);
      const sx = ix0 < ix1 ? 1 : -1;
      const sy = iy0 < iy1 ? 1 : -1;
      let err = dx - dy;
      const off = Math.floor(thickness / 2);

      ctx.fillStyle = color;
      while (true) {
        ctx.fillRect(ix0 - off, iy0 - off, thickness, thickness);
        if (ix0 === ix1 && iy0 === iy1) break;
        const e2 = err * 2;
        if (e2 > -dy) {
          err -= dy;
          ix0 += sx;
        }
        if (e2 < dx) {
          err += dx;
          iy0 += sy;
        }
      }
    }

    drawPixelCircle(ctx, cx, cy, r, fill) {
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      const ir = Math.round(r);
      ctx.fillStyle = fill;
      for (let dy = -ir; dy <= ir; dy++) {
        const span = Math.floor(Math.sqrt(Math.max(0, ir * ir - dy * dy)));
        ctx.fillRect(ix - span, iy + dy, span * 2 + 1, 1);
      }
    }

    drawPixelRing(ctx, cx, cy, rOuter, rInner, fill) {
      const ix = Math.round(cx);
      const iy = Math.round(cy);
      const ro = Math.round(rOuter);
      const ri = Math.round(rInner);
      ctx.fillStyle = fill;
      for (let dy = -ro; dy <= ro; dy++) {
        const spanO = Math.floor(Math.sqrt(Math.max(0, ro * ro - dy * dy)));
        if (Math.abs(dy) >= ri) {
          ctx.fillRect(ix - spanO, iy + dy, spanO * 2 + 1, 1);
        } else {
          const spanI = Math.floor(Math.sqrt(Math.max(0, ri * ri - dy * dy)));
          const w = spanO - spanI;
          if (w > 0) {
            ctx.fillRect(ix - spanO, iy + dy, w, 1);
            ctx.fillRect(ix + spanI + 1, iy + dy, w, 1);
          }
        }
      }
    }

    // Crisp 16-bit Bayer-Dithered Horizontal Sky Gradient
    drawDitheredSky(ctx, bands, maxH) {
      const totalH = maxH || this.H;
      const count = bands.length;
      const bh = Math.ceil(totalH / count);
      for (let i = 0; i < count; i++) {
        const y0 = i * bh;
        ctx.fillStyle = bands[i];
        ctx.fillRect(0, y0, this.W, bh);
        // Classic 16-bit ordered dither seam between adjacent sky bands
        if (i < count - 1) {
          const seamY = y0 + bh - 4;
          ctx.fillStyle = bands[i + 1];
          for (let x = 0; x < this.W; x += 4) {
            ctx.fillRect(x, seamY, 1, 1);
            ctx.fillRect(x + 2, seamY + 1, 1, 1);
            ctx.fillRect(x, seamY + 2, 2, 1);
            ctx.fillRect(x + 1, seamY + 3, 2, 1);
          }
        }
      }
    }

    drawGlow(ctx, key, cx, cy, alphaMult = 1) {
      const baseA = this._activeGlowAlpha !== undefined ? this._activeGlowAlpha : 1;
      const effA = baseA * alphaMult;
      if (effA <= 0.01) return;
      const stamp = this.atlas.glows[key];
      if (!stamp) return;
      if (effA < 0.99) {
        ctx.save();
        ctx.globalAlpha = ctx.globalAlpha * Math.max(0, Math.min(1, effA));
        ctx.drawImage(stamp, Math.round(cx - stamp.width / 2), Math.round(cy - stamp.height / 2));
        ctx.restore();
      } else {
        ctx.drawImage(stamp, Math.round(cx - stamp.width / 2), Math.round(cy - stamp.height / 2));
      }
    }

    drawPixelGear(ctx, x, y, sizeKey, angle) {
      const stamp = this.atlas.getGearFrame(sizeKey, angle);
      ctx.drawImage(stamp, Math.round(x - stamp.width / 2), Math.round(y - stamp.height / 2));
    }

    drawPixelAurora(ctx, time, camOffset) {
      ctx.save();
      for (let x = 0; x < this.W; x += 4) {
        const wave1 = Math.sin((x + camOffset) * 0.015 + time * 0.55);
        const wave2 = Math.cos((x + camOffset) * 0.009 - time * 0.35);
        const yBase = Math.round(48 + wave1 * 18 + wave2 * 10);
        const ribbonH = Math.round(18 + (wave1 + 1) * 11);
        ctx.fillStyle = 'rgba(45, 212, 191, 0.09)';
        ctx.fillRect(x, yBase, 2, ribbonH);
        ctx.fillStyle = 'rgba(125, 211, 252, 0.08)';
        ctx.fillRect(x + 2, yBase + 4, 2, Math.max(4, ribbonH - 6));
        if ((x + Math.floor(time * 8)) % 16 === 0) {
          ctx.fillStyle = 'rgba(255, 214, 89, 0.08)';
          ctx.fillRect(x, yBase + 2, 2, Math.floor(ribbonH * 0.5));
        }
      }
      ctx.restore();
    }

    drawPixelMoon(ctx, x, y, skyCol, bloom) {
      const ix = Math.round(x);
      const iy = Math.round(y);
      if (bloom) {
        this.drawGlow(ctx, 'lunar', ix, iy);
      }
      this.drawPixelCircle(ctx, ix, iy, 16, '#fff7d6');
      this.drawPixelCircle(ctx, ix - 3, iy + 2, 3, '#e6d7a8'); // subtle pixel crater
      this.drawPixelCircle(ctx, ix - 7, iy - 4, 2, '#e6d7a8');
      this.drawPixelCircle(ctx, ix + 7, iy - 4, 14, skyCol);
    }

    drawTwinklingStars(ctx, time, parallaxX) {
      this.stars.forEach((st) => {
        const sx = Math.round(((st.x - parallaxX) % this.W + this.W) % this.W);
        const tw = Math.sin(time * 2.1 + st.phase);
        if (tw < -0.45) return;
        if (st.kind === 2) {
          ctx.fillStyle = tw > 0.25 ? '#fff5bf' : '#ffd659';
          ctx.fillRect(sx, st.y, 1, 1);
          if (tw > 0.35) {
            ctx.fillRect(sx - 1, st.y, 3, 1);
            ctx.fillRect(sx, st.y - 1, 1, 3);
          }
        } else if (st.kind === 1 && tw > 0.2) {
          ctx.fillStyle = '#f1f5f9';
          ctx.fillRect(sx - 1, st.y, 3, 1);
          ctx.fillRect(sx, st.y - 1, 1, 3);
        } else {
          ctx.fillStyle = tw > 0.3 ? '#f8fafc' : '#94a3b8';
          ctx.fillRect(sx, st.y, 1, 1);
        }
      });
    }

    updateAmbientEffects(dt, windForce, settingsOrQuality) {
      const cfg = this.getAmbientConfig(settingsOrQuality);
      if (cfg.snowCount > 0) {
        for (let i = 0; i < cfg.snowCount; i++) {
          const s = this.snowflakes[i];
          s.phase += dt * (1.8 + s.layer * 0.4) * cfg.swayScale;
          s.y += s.speedY * cfg.snowSpeedScale * dt;
          const layerWind = windForce * (0.45 + s.layer * 0.35);
          s.x += (s.speedX * cfg.snowSpeedScale + layerWind + Math.sin(s.phase) * (5 + s.layer * 3) * cfg.swayScale) * dt;
          if (s.y > this.H + 4) {
            s.y = -4;
            s.x = Math.random() * this.W;
          }
          if (s.x < -6) s.x = this.W + 6;
          if (s.x > this.W + 6) s.x = -6;
        }
      }
      if (cfg.moteCount > 0 && this.ambientMotes) {
        for (let i = 0; i < cfg.moteCount; i++) {
          const m = this.ambientMotes[i];
          m.phase += dt * m.swayFreq;
          m.ry -= m.speedY * dt;
          if (m.ry < 0) {
            m.ry += 1;
            m.rx = (m.rx + 0.37) % 1;
          }
        }
      }
    }

    updateSnow(dt, windForce, settingsOrQuality) {
      this.updateAmbientEffects(dt, windForce, settingsOrQuality);
    }

    drawSnow(ctx, settingsOrQuality, layerFilter) {
      const cfg = this.getAmbientConfig(settingsOrQuality);
      if (cfg.snowCount <= 0) return;
      if (layerFilter !== undefined && layerFilter > cfg.maxLayer) return;

      ctx.save();
      for (let i = 0; i < cfg.snowCount; i++) {
        const s = this.snowflakes[i];
        if (s.layer > cfg.maxLayer) continue;
        if (layerFilter !== undefined && s.layer !== layerFilter) continue;
        const sx = Math.round(s.x);
        const sy = Math.round(s.y);
        const alpha = Math.max(0.18, Math.min(1, s.alpha * cfg.snowAlphaScale));
        ctx.fillStyle = cfg.tod.mode === 'dawn'
          ? `rgba(255, 244, 232, ${alpha.toFixed(2)})`
          : `rgba(235, 244, 255, ${alpha.toFixed(2)})`;
        if (s.size === 3 && cfg.quality === 'high') {
          // 3x3 pixel cross snowflake with crisp bright center on High preset
          ctx.fillRect(sx, sy - 1, 1, 3);
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillStyle = (i + Math.floor(s.phase * 2)) % 5 === 0 ? '#fff5bf' : '#ffffff';
          ctx.fillRect(sx, sy, 1, 1);
        } else {
          ctx.fillRect(sx, sy, Math.min(2, s.size), Math.min(2, s.size));
        }
      }
      ctx.restore();
    }

    drawWarmMotesInZone(ctx, cx, baseY, halfW, spanH, time, count, seed = 0, mode = 'brass') {
      if (!count || !this.ambientMotes || count <= 0) return;
      const n = Math.min(this.ambientMotes.length, count);
      ctx.save();
      for (let i = 0; i < n; i++) {
        const m = this.ambientMotes[i];
        const rx = (m.rx + ((seed * 0.17 + i * 0.23) % 1)) % 1;
        const ry = (m.ry + ((seed * 0.11 + i * 0.19) % 1)) % 1;
        const px = Math.round(cx + (rx - 0.5) * 2 * halfW + Math.sin(m.phase + seed + i) * m.swayAmp * halfW);
        const py = Math.round(baseY - ry * spanH);
        const blink = 0.45 + 0.55 * Math.sin(time * 3.1 + m.phase + i);
        if (blink < 0.28) continue;
        ctx.globalAlpha = Math.min(0.92, blink * (mode === 'ember' ? 0.88 : 0.72));
        if (mode === 'ember') {
          ctx.fillStyle = m.isEmber ? '#ff7482' : (i % 2 === 0 ? '#ffd659' : '#f59e0b');
        } else {
          ctx.fillStyle = i % 3 === 0 ? '#fff5bf' : (i % 2 === 0 ? '#ffd659' : '#d99b26');
        }
        ctx.fillRect(px, py, m.size, 1);
      }
      ctx.restore();
    }

    renderLitZoneMotes(ctx, level, state, eff, time, camX) {
      const cfg = this.getAmbientConfig(eff);
      if (cfg.moteCount <= 0) return;

      const perLantern = Math.max(2, Math.min(8, Math.ceil(cfg.moteCount * 0.22)));
      for (let i = 0; i < level.lanterns.length; i++) {
        const l = level.lanterns[i];
        if (!l.lit) continue;
        const lx = Math.round(l.x * 0.5);
        if (lx < camX - 48 || lx > camX + this.W + 48) continue;
        const ly = Math.round(l.y * 0.5) - 24;
        this.drawWarmMotesInZone(ctx, lx, ly, 22, 34, time, perLantern, i + 1, 'ember');
      }

      if (state.puzzleSolved && level.puzzleTerminal) {
        const tx = Math.round(level.puzzleTerminal.x * 0.5);
        if (tx >= camX - 48 && tx <= camX + this.W + 48) {
          this.drawWarmMotesInZone(ctx, tx, Math.round(level.puzzleTerminal.y * 0.5) - 10, 26, 42, time, perLantern, 19, 'brass');
        }
      }
    }

    drawPixelPineTree(ctx, x, baseY, h, colDark, colMid, colSnow) {
      const ix = Math.round(x);
      const iy = Math.round(baseY);
      // Trunk
      ctx.fillStyle = '#2d170c';
      ctx.fillRect(ix - 2, iy - 6, 5, 6);
      ctx.fillStyle = '#4c2b15';
      ctx.fillRect(ix - 1, iy - 6, 2, 6);
      // Tiered snowy pine boughs
      for (let row = 0; row < h; row++) {
        const tier = row % 6;
        const progress = row / h;
        const width = Math.max(1, Math.floor(progress * (h * 0.48)) + (tier > 2 ? 2 : 0));
        const y = iy - h - 4 + row;
        ctx.fillStyle = colDark;
        ctx.fillRect(ix - width, y, width * 2 + 1, 1);
        if (width > 2) {
          ctx.fillStyle = colMid;
          ctx.fillRect(ix - width + 1, y, Math.max(1, width - 1), 1);
        }
        if (tier === 0 || tier === 1) {
          ctx.fillStyle = colSnow || '#dce8fb';
          const sw = Math.max(1, Math.floor(width * 0.85));
          ctx.fillRect(ix - sw, y, sw * 2 + 1, 1);
        }
      }
    }

    // Animated Rising Pixel Chimney Smoke
    drawChimneySmoke(ctx, cx, cy, time, windTilt = 0) {
      for (let i = 0; i < 4; i++) {
        const t = ((time * 0.55 + i * 0.25) % 1);
        const sx = Math.round(cx + Math.sin(time * 2 + i * 1.7) * 2 + t * windTilt * 14);
        const sy = Math.round(cy - 3 - t * 24);
        const sz = t < 0.35 ? 2 : t < 0.7 ? 3 : 4;
        ctx.fillStyle = `rgba(216, 228, 248, ${(1 - t) * 0.42})`;
        ctx.fillRect(sx - Math.floor(sz / 2), sy, sz, Math.max(2, sz - 1));
      }
    }

    // =========================================================================
    // MAJESTIC 16-BIT GRAND CLOCKTOWER (Native 1:1 Pixel Art — ZERO mixels!)
    // =========================================================================
    drawGrandClocktowerFull(ctx, cx, baseY, time, litRatio, frozenMode, bloom) {
      const ix = Math.round(cx);
      const by = Math.round(baseY);
      const gSpeed = frozenMode ? 0.08 : 0.42;

      // Flanking giant interlocking pixel gears peeking from behind belfry
      this.drawPixelGear(ctx, ix - 48, by - 144, 'md', time * gSpeed);
      this.drawPixelGear(ctx, ix + 50, by - 122, 'md', -time * gSpeed * 1.2);
      this.drawPixelGear(ctx, ix + 44, by - 164, 'sm', time * gSpeed * 1.6);

      // Main Tower Ashlar Stone Shaft (88px wide, 200px tall)
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(ix - 45, by - 200, 90, 200);
      ctx.fillStyle = '#141e40';
      ctx.fillRect(ix - 44, by - 199, 88, 199);

      // Shaded stone brick masonry courses
      for (let y = by - 196; y < by; y += 8) {
        const off = ((y / 8) | 0) % 2 === 0 ? 0 : 8;
        for (let x = ix - 42 + off; x < ix + 36; x += 16) {
          ctx.fillStyle = '#1d2b57';
          ctx.fillRect(x, y, 14, 6);
          ctx.fillStyle = '#293b70';
          ctx.fillRect(x, y, 13, 1);
        }
      }

      // Stepped Side Buttresses & Stone Quoins
      ctx.fillStyle = '#0c132b';
      ctx.fillRect(ix - 52, by - 170, 9, 170);
      ctx.fillRect(ix + 43, by - 170, 9, 170);
      ctx.fillStyle = '#243566';
      ctx.fillRect(ix - 50, by - 168, 3, 168);
      ctx.fillRect(ix + 44, by - 168, 3, 168);
      // Stone ledges & snow caps on buttresses
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ix - 53, by - 171, 11, 2);
      ctx.fillRect(ix + 42, by - 171, 11, 2);

      // Twin Corner Pinnacles with Brass Needle Spires
      [-48, 47].forEach((dx) => {
        for (let sy = 0; sy < 34; sy++) {
          const hw = Math.max(1, Math.floor((1 - sy / 34) * 7));
          ctx.fillStyle = sy % 6 === 0 ? '#2f4580' : '#18244a';
          ctx.fillRect(ix + dx - hw, by - 171 - sy, hw * 2 + 1, 1);
          if (sy < 12) {
            ctx.fillStyle = '#e4eeff';
            ctx.fillRect(ix + dx - hw, by - 171 - sy, 2, 1);
          }
        }
        ctx.fillStyle = '#d99b26';
        ctx.fillRect(ix + dx - 1, by - 206, 3, 2);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(ix + dx, by - 210, 1, 5);
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(ix + dx, by - 211, 1, 1);
      });

      // Stepped Gothic Slate Spire + Thick Snow Edges
      for (let sy = 0; sy < 82; sy++) {
        const hw = Math.max(1, Math.floor((1 - sy / 82) * 50));
        const y = by - 200 - sy;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(ix - hw - 1, y, hw * 2 + 2, 1);
        ctx.fillStyle = sy % 7 === 0 ? '#324880' : '#18254d';
        ctx.fillRect(ix - hw, y, hw * 2, 1);
        // Moonlight left shingle highlight
        if (hw > 3) {
          ctx.fillStyle = '#25386e';
          ctx.fillRect(ix - hw + 2, y, Math.floor(hw * 0.7), 1);
        }
        // Thick crisp snow along roof slope edges
        if (sy < 72) {
          const snowW = sy < 10 ? 5 : 3;
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(ix - hw, y, Math.min(snowW, hw), 1);
          ctx.fillStyle = '#c8daf5';
          ctx.fillRect(ix + hw - Math.min(snowW, hw), y, Math.min(snowW, hw), 1);
        }
      }
      // Snow-draped cornice ledge under spire
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(ix - 48, by - 201, 96, 3);
      ctx.fillStyle = '#a9c1e8';
      ctx.fillRect(ix - 48, by - 198, 96, 2);

      // Brass Clockwork Steeple Cupola & Tapered Needle Spire (zero crossbar silhouette)
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(ix - 4, by - 284, 8, 3);
      ctx.fillRect(ix - 3, by - 288, 6, 4);
      ctx.fillRect(ix - 2, by - 293, 4, 5);
      ctx.fillStyle = '#b5630a';
      ctx.fillRect(ix - 3, by - 283, 6, 2);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(ix - 2, by - 287, 4, 4);
      ctx.fillRect(ix - 1, by - 288, 2, 1);
      ctx.fillRect(ix - 1, by - 293, 2, 5);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(ix - 2, by - 286, 3, 2);
      ctx.fillRect(ix - 1, by - 293, 1, 6);
      ctx.fillRect(ix, by - 298, 1, 5);
      ctx.fillStyle = '#fff5bf';
      ctx.fillRect(ix - 2, by - 286, 1, 1);
      ctx.fillRect(ix, by - 299, 1, 1);

      // Warm Bayer-Dithered Clockface Glow
      if (bloom && litRatio > 0.1) {
        this.drawGlow(ctx, litRatio > 0.6 ? 'gold_xl' : 'amber_lg', ix, by - 148);
      }

      // Great Clockface Surround (Brass Bezel + Illuminated/Frozen Dial)
      this.drawPixelCircle(ctx, ix, by - 148, 35, '#090d1e');
      this.drawPixelCircle(ctx, ix, by - 148, 34, '#d99b26');
      this.drawPixelRing(ctx, ix, by - 148, 34, 31, '#ffd659');
      this.drawPixelCircle(ctx, ix, by - 148, 30, frozenMode ? '#101a38' : '#261a14');
      this.drawPixelRing(ctx, ix, by - 148, 29, 27, frozenMode ? '#1c2f61' : '#5e3716');

      // Internal Clockwork Gear Visible Behind Hands
      this.drawPixelGear(ctx, ix, by - 148, 'sm', time * (frozenMode ? 0.12 : 0.45));

      // Crisp Pixel Dial Tick Marks & XII / III / VI / IX Markers
      ctx.fillStyle = '#fff6dc';
      // XII (top)
      ctx.fillRect(ix - 3, by - 174, 2, 5);
      ctx.fillRect(ix + 1, by - 174, 2, 5);
      // III (right)
      ctx.fillRect(ix + 22, by - 149, 5, 2);
      // VI (bottom)
      ctx.fillRect(ix - 1, by - 125, 3, 5);
      // IX (left)
      ctx.fillRect(ix - 27, by - 149, 5, 2);
      // Diagonal hour dots
      [[-17, -17], [17, -17], [17, 17], [-17, 17]].forEach(([dx, dy]) => {
        ctx.fillRect(ix + dx, by - 148 + dy, 2, 2);
      });

      // Clock Hands (frozen just before midnight until restored!)
      const minAng = frozenMode ? -0.18 + Math.sin(time * 2) * 0.02 : time * 0.35;
      this.drawPixelLine(ctx, ix, by - 148, ix + Math.sin(minAng) * 20, by - 148 - Math.cos(minAng) * 20, '#ffd659', 2);
      this.drawPixelLine(ctx, ix, by - 148, ix + 11, by - 148 - 7, '#d63644', 2);
      this.drawPixelCircle(ctx, ix, by - 148, 3, '#fff5bf');

      // Gothic Arched Belfry Windows (warm golden glow as lanterns relight!)
      [-21, 0, 21].forEach((wx) => {
        const wy = by - 92;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(ix + wx - 6, wy, 12, 28);
        ctx.fillRect(ix + wx - 4, wy - 4, 8, 4);
        const lit = litRatio > 0.25;
        ctx.fillStyle = lit ? '#f59e0b' : '#18254a';
        ctx.fillRect(ix + wx - 5, wy + 1, 10, 26);
        ctx.fillRect(ix + wx - 3, wy - 3, 6, 4);
        if (lit) {
          ctx.fillStyle = '#ffd659';
          ctx.fillRect(ix + wx - 3, wy + 3, 6, 18);
          ctx.fillStyle = '#fff5bf';
          ctx.fillRect(ix + wx - 1, wy + 5, 2, 10);
        }
        // Lead gothic tracery bar
        ctx.fillStyle = '#0e1630';
        ctx.fillRect(ix + wx - 1, wy - 2, 2, 29);
        ctx.fillRect(ix + wx - 5, wy + 12, 10, 2);
        // Snowy sill
        ctx.fillStyle = '#e4eeff';
        ctx.fillRect(ix + wx - 6, wy + 27, 12, 2);
      });

      // Grand Stained-Glass Rose Window / Entry Arch near Base
      const ry = by - 36;
      this.drawPixelCircle(ctx, ix, ry, 14, '#090d1e');
      this.drawPixelCircle(ctx, ix, ry, 12, litRatio > 0.4 ? '#d63644' : '#1a274d');
      this.drawPixelCircle(ctx, ix, ry, 8, litRatio > 0.4 ? '#ffd659' : '#26386b');
      this.drawPixelCircle(ctx, ix, ry, 4, litRatio > 0.4 ? '#fff5bf' : '#141e3b');
    }

    // Crisp Native 1:1 Pixel Distant Grand Clocktower Silhouette (for Streets & Bazaar!)
    drawGrandClocktowerDistant(ctx, cx, baseY, time, litRatio, bloom) {
      const ix = Math.round(cx);
      const by = Math.round(baseY);

      // Distant gears
      this.drawPixelGear(ctx, ix - 28, by - 92, 'sm', time * 0.1);
      this.drawPixelGear(ctx, ix + 29, by - 78, 'sm', -time * 0.12);

      // Tower shaft
      ctx.fillStyle = '#0d1633';
      ctx.fillRect(ix - 25, by - 126, 50, 126);
      ctx.fillStyle = '#16234a';
      ctx.fillRect(ix - 23, by - 124, 46, 124);
      // Buttresses
      ctx.fillStyle = '#0a1129';
      ctx.fillRect(ix - 29, by - 108, 5, 108);
      ctx.fillRect(ix + 24, by - 108, 5, 108);

      // Spire
      for (let sy = 0; sy < 52; sy++) {
        const hw = Math.max(1, Math.floor((1 - sy / 52) * 28));
        ctx.fillStyle = sy % 6 === 0 ? '#243666' : '#121d3d';
        ctx.fillRect(ix - hw, by - 126 - sy, hw * 2, 1);
        if (sy < 46) {
          ctx.fillStyle = '#c8daf5';
          ctx.fillRect(ix - hw, by - 126 - sy, 2, 1);
        }
      }
      // Brass Clockwork Cupola & Pointed Spire Finial (zero crossbar)
      ctx.fillStyle = '#b5630a';
      ctx.fillRect(ix - 2, by - 179, 4, 2);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(ix - 2, by - 181, 4, 2);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(ix - 1, by - 184, 2, 4);
      ctx.fillRect(ix, by - 187, 1, 3);
      ctx.fillStyle = '#fff5bf';
      ctx.fillRect(ix - 1, by - 181, 1, 1);
      ctx.fillRect(ix, by - 188, 1, 1);

      if (bloom && litRatio > 0.15) {
        this.drawGlow(ctx, 'amber_md', ix, by - 94);
      }
      // Clockface
      this.drawPixelCircle(ctx, ix, by - 94, 18, '#d99b26');
      this.drawPixelCircle(ctx, ix, by - 94, 15, '#101a38');
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(ix, by - 106, 1, 13);
      ctx.fillRect(ix, by - 95, 9, 1);

      // Lower glowing lancet slits
      [-11, 0, 11].forEach((wx) => {
        ctx.fillStyle = litRatio > 0.25 ? '#f59e0b' : '#192752';
        ctx.fillRect(ix + wx - 2, by - 58, 5, 14);
      });
    }

    // =========================================================================
    // COZY EUROPEAN HALF-TIMBERED PIXEL TOWNHOUSE WITH WARM WINDOW LIGHTS
    // =========================================================================
    drawPixelTownhouse(ctx, hx, baseY, w, h, roofH, isWarmed, bloom, styleSeed, time, windTilt = 0, windowStates = null) {
      const ix = Math.round(hx);
      const yTop = Math.round(baseY - h);
      const variant = Math.abs(styleSeed) % 3;
      const anyWindowLit = windowStates ? windowStates.some((ws) => ws.level > 0.25) : isWarmed;

      // Wall palette variation (deep winter slate, warm plum-indigo, dark timber navy)
      const wallCol = variant === 0 ? '#131f42' : variant === 1 ? '#19244a' : '#1c2042';
      const trimCol = variant === 0 ? '#233566' : variant === 1 ? '#2e3b6b' : '#31325e';
      const beamCol = '#0b1126';

      // Main House Facade
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(ix - 1, yTop, w + 2, h);
      ctx.fillStyle = wallCol;
      ctx.fillRect(ix, yTop, w, h);

      // Half-timbered vertical & horizontal beams (classic fairytale European winter village!)
      ctx.fillStyle = beamCol;
      ctx.fillRect(ix, yTop, 3, h);
      ctx.fillRect(ix + w - 3, yTop, 3, h);
      ctx.fillRect(ix, yTop + Math.floor(h * 0.48), w, 2);
      ctx.fillRect(ix + Math.floor(w * 0.5) - 1, yTop, 2, Math.floor(h * 0.48));
      // Stone plinth along base
      ctx.fillStyle = trimCol;
      ctx.fillRect(ix + 1, baseY - 12, w - 2, 12);
      for (let bx = ix + 2; bx < ix + w - 4; bx += 10) {
        ctx.fillStyle = beamCol;
        ctx.fillRect(bx, baseY - 12, 1, 12);
      }

      // Brick Chimney + Animated Smoke
      const chimX = variant === 1 ? ix + 12 : ix + w - 22;
      const chimY = yTop - Math.floor(roofH * 0.72);
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(chimX - 1, chimY, 12, 18);
      ctx.fillStyle = '#6b2c2c';
      ctx.fillRect(chimX, chimY + 1, 10, 17);
      ctx.fillStyle = '#944038';
      ctx.fillRect(chimX + 1, chimY + 2, 4, 15);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(chimX - 2, chimY - 2, 14, 3);
      if (anyWindowLit || variant === 0) {
        this.drawChimneySmoke(ctx, chimX + 5, chimY - 2, time + styleSeed * 0.9, windTilt);
      }

      // Steep Stepped Pixel Gable Roof + Thick Snow Blanket + Eave Icicles
      const halfW = Math.floor(w / 2) + 7;
      const centerX = ix + Math.floor(w / 2);
      for (let sy = 0; sy < roofH; sy++) {
        const span = Math.max(2, Math.floor((1 - sy / roofH) * halfW));
        const ry = yTop - sy;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(centerX - span - 1, ry, span * 2 + 2, 1);
        ctx.fillStyle = sy % 5 === 0 ? '#273a70' : '#17244a';
        ctx.fillRect(centerX - span, ry, span * 2, 1);
        // Thick fluffy snow crest draping both roof slopes
        const sw = Math.min(span, 5);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(centerX - span, ry, sw, 2);
        ctx.fillStyle = '#c8daf5';
        ctx.fillRect(centerX + span - sw, ry, sw, 2);
      }
      // Snow overhang along bottom eaves + crisp pixel icicles
      ctx.fillStyle = '#e4eeff';
      ctx.fillRect(centerX - halfW, yTop, halfW * 2, 3);
      ctx.fillStyle = '#7dd3fc';
      for (let icx = ix + 4; icx < ix + w - 4; icx += 12) {
        ctx.fillRect(icx, yTop + 3, 2, 3);
        ctx.fillRect(icx, yTop + 6, 1, 2);
      }

      // Cozy Attic Dormer Window inside Gable
      if (roofH >= 30) {
        const ax = centerX - 5;
        const ay = yTop - Math.floor(roofH * 0.45);
        const aState = windowStates && windowStates[0];
        const aLvl = aState
          ? Math.max(0, Math.min(1, aState.level * (0.88 + 0.12 * Math.sin(aState.flickerPhase))))
          : (isWarmed ? 1 : 0);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(ax - 1, ay - 1, 12, 11);
        if (aLvl > 0.72) ctx.fillStyle = '#ffd659';
        else if (aLvl > 0.36) ctx.fillStyle = '#f59e0b';
        else if (aLvl > 0.1) ctx.fillStyle = '#9a4312';
        else ctx.fillStyle = '#0d152e';
        ctx.fillRect(ax, ay, 10, 9);
        if (aLvl > 0.75 && Math.sin(time * 5 + styleSeed) > 0.45) {
          ctx.fillStyle = '#fff5bf';
          ctx.fillRect(ax + 2, ay + 2, 2, 2);
        }
        ctx.fillStyle = aLvl > 0.2 ? '#941c2c' : '#253563';
        ctx.fillRect(ax + 4, ay, 2, 9);
        ctx.fillRect(ax, ay + 4, 10, 1);
      }

      // Upper & Lower Story Glowing Warm Mullioned Windows
      const winPositions = [
        { x: ix + 12, y: yTop + 12, w: 16, h: 18 },
        { x: ix + w - 28, y: yTop + 12, w: 16, h: 18 }
      ];
      if (h >= 78) {
        winPositions.push({ x: ix + 12, y: yTop + 42, w: 16, h: 18 });
        // Festive doorway with evergreen holly wreath on lower right
        const dx = ix + w - 28;
        const dy = baseY - 26;
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(dx - 1, dy - 1, 18, 27);
        ctx.fillStyle = '#59301a';
        ctx.fillRect(dx, dy, 16, 26);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(dx + 2, dy + 2, 5, 22);
        ctx.fillRect(dx + 9, dy + 2, 5, 22);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(dx + 12, dy + 14, 2, 2); // brass doorknob
        // Tiny green pixel wreath + red bow on door
        ctx.fillStyle = '#15803d';
        ctx.fillRect(dx + 5, dy + 5, 6, 6);
        ctx.fillStyle = '#59301a';
        ctx.fillRect(dx + 7, dy + 7, 2, 2);
        ctx.fillStyle = '#d63644';
        ctx.fillRect(dx + 7, dy + 5, 2, 2);
      }

      winPositions.forEach((wp, wIdx) => {
        const wState = windowStates && windowStates[wIdx + 1];
        const flicker = wState
          ? 0.87 + 0.09 * Math.sin(wState.flickerPhase) + 0.06 * Math.sin(wState.twinklePhase * 2.1)
          : (isWarmed ? 0.94 + 0.06 * Math.sin(time * 3.5 + wIdx + styleSeed) : 1);
        const rawLvl = wState ? wState.level : (isWarmed ? 1 : 0);
        const effLvl = rawLvl > 0.03 ? Math.max(0, Math.min(1, rawLvl * flicker)) : 0;

        if (effLvl > 0.22 && bloom) {
          ctx.save();
          ctx.globalAlpha = Math.min(1, effLvl * 1.05);
          this.drawGlow(ctx, 'amber_sm', wp.x + wp.w / 2, wp.y + wp.h / 2);
          ctx.restore();
        }
        // Wooden shutters flanking window
        ctx.fillStyle = effLvl > 0.4 ? '#8c1d2c' : effLvl > 0.12 ? '#4d1a30' : '#1b2952';
        ctx.fillRect(wp.x - 4, wp.y, 3, wp.h);
        ctx.fillRect(wp.x + wp.w + 1, wp.y, 3, wp.h);
        // Outer window frame
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(wp.x - 1, wp.y - 1, wp.w + 2, wp.h + 2);
        if (effLvl > 0.72) {
          // Warm candlelit honey-gold window interior + twinkle glint!
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(wp.x, wp.y, wp.w, wp.h);
          ctx.fillStyle = wIdx % 2 === 0 ? '#ffd659' : '#ffae33';
          ctx.fillRect(wp.x + 1, wp.y + 1, wp.w - 2, wp.h - 3);
          ctx.fillStyle = '#fff5bf';
          const twinkleH = wState && Math.sin(wState.twinklePhase) > 0.35 ? 7 : 5;
          ctx.fillRect(wp.x + 3, wp.y + 4, wp.w - 6, twinkleH);
          // Cozy drawn crimson curtains in top corners
          ctx.fillStyle = '#b02433';
          ctx.fillRect(wp.x, wp.y, 3, 6);
          ctx.fillRect(wp.x + wp.w - 3, wp.y, 3, 6);
        } else if (effLvl > 0.36) {
          // Transitional warm amber lamp stage
          ctx.fillStyle = '#b45309';
          ctx.fillRect(wp.x, wp.y, wp.w, wp.h);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(wp.x + 2, wp.y + 2, wp.w - 4, wp.h - 4);
          ctx.fillStyle = '#ffd659';
          ctx.fillRect(wp.x + 4, wp.y + 5, wp.w - 8, 5);
          ctx.fillStyle = '#7f1d1d';
          ctx.fillRect(wp.x, wp.y, 3, 5);
          ctx.fillRect(wp.x + wp.w - 3, wp.y, 3, 5);
        } else if (effLvl > 0.08) {
          // Soft dim hearth ember fade stage
          ctx.fillStyle = '#451a14';
          ctx.fillRect(wp.x, wp.y, wp.w, wp.h);
          ctx.fillStyle = '#92400e';
          ctx.fillRect(wp.x + 3, wp.y + 4, wp.w - 6, wp.h - 7);
        } else {
          ctx.fillStyle = '#0a1229';
          ctx.fillRect(wp.x, wp.y, wp.w, wp.h);
          ctx.fillStyle = '#182852';
          ctx.fillRect(wp.x + 1, wp.y + 1, 5, wp.h - 2);
        }
        // Mullion crossbars
        ctx.fillStyle = effLvl > 0.25 ? '#6b201c' : '#253869';
        ctx.fillRect(wp.x + Math.floor(wp.w / 2) - 1, wp.y, 2, wp.h);
        ctx.fillRect(wp.x, wp.y + Math.floor(wp.h / 2) - 1, wp.w, 2);
        // Snowy window sill
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(wp.x - 2, wp.y + wp.h, wp.w + 4, 2);
        ctx.fillStyle = '#a9c1e8';
        ctx.fillRect(wp.x - 2, wp.y + wp.h + 2, wp.w + 4, 1);
      });
    }

    // =========================================================================
    // BOOT-UP STUDIO SPLASH SCREEN (CRISP PIXEL-ART RENDERING + SMOOTH FADE)
    // =========================================================================
    renderSplashScene(splash) {
      const ctx = this.ctx;
      this.enforceCrisp(ctx);

      // Clean dark midnight-blue/black backdrop fading seamlessly to pure black core
      ctx.fillStyle = '#000000';
      ctx.fillRect(0, 0, this.W, this.H);

      const edgeGradTop = ctx.createLinearGradient(0, 0, 0, 52);
      edgeGradTop.addColorStop(0, '#04091b');
      edgeGradTop.addColorStop(1, '#000000');
      ctx.fillStyle = edgeGradTop;
      ctx.fillRect(0, 0, this.W, 52);

      const edgeGradBot = ctx.createLinearGradient(0, this.H - 52, 0, this.H);
      edgeGradBot.addColorStop(0, '#000000');
      edgeGradBot.addColorStop(1, '#04091b');
      ctx.fillStyle = edgeGradBot;
      ctx.fillRect(0, this.H - 52, this.W, 52);

      if (splash.alpha > 0.005 && this.splashLoaded && this.splashImage.naturalWidth > 0) {
        const img = this.splashImage;
        const aspect = img.naturalWidth / img.naturalHeight;
        const maxW = 480;
        const maxH = 264;
        let drawH = maxH;
        let drawW = Math.round(drawH * aspect);
        if (drawW > maxW) {
          drawW = maxW;
          drawH = Math.round(drawW / aspect);
        }
        const dx = Math.round((this.W - drawW) / 2);
        const dy = Math.round((this.H - drawH) / 2) - 4;

        ctx.save();
        this.enforceCrisp(ctx);
        ctx.globalAlpha = Math.max(0, Math.min(1, splash.alpha));
        ctx.drawImage(img, dx, dy, drawW, drawH);
        ctx.restore();
      }
    }

    // =========================================================================
    // MAIN MENU WINTER WONDERLAND SCENE
    // =========================================================================
    renderMenuScene(time, settings, grinch, revealBlackAlpha = 0) {
      const ctx = this.ctx;
      this.enforceCrisp(ctx);
      const eff = this.withEffectiveSettings(settings);
      const tod = this.getAtmosphereState(eff);

      // 1. Bayer-Dithered 16-bit Sky (respects Admin Dawn / Time-of-Day presets)
      const menuBands = this.getSkyBandsForAtmosphere(tod, ['#050816', '#080e24', '#0d1636', '#13204a', '#1b2c61', '#223670']);
      this.drawDitheredSky(ctx, menuBands);
      this.drawAtmosphereHorizon(ctx, tod, 316);

      // 2. Shimmering Pixel Aurora Borealis Ribbons
      if (tod.mode !== 'morning') {
        this.drawPixelAurora(ctx, time, 0);
      }

      // 3. Twinkling Pixel Stars & Cratered Crescent Moon
      if (tod.mode !== 'morning') {
        this.drawTwinklingStars(ctx, time, 0);
        this.drawPixelMoon(ctx, 538, 56, menuBands[1] || '#080e24', eff.bloom);
      }

      // 4. Far Falling Snow Layer (behind mountains & village)
      this.drawSnow(ctx, eff, 0);

      // 5. Snow-Capped Alpine Pixel Mountain Range
      for (let mx = 0; mx < this.W; mx += 2) {
        const p1 = Math.abs(((mx + 50) % 240) - 120) * 0.52;
        const p2 = Math.abs(((mx * 1.3 + 20) % 170) - 85) * 0.34;
        const my = Math.round(284 - p1 - p2);
        ctx.fillStyle = '#0d1736';
        ctx.fillRect(mx, my, 2, this.H - my);
        // Moonlit alpine snow ridge highlight on left-facing mountain slopes
        if (my < 238) {
          ctx.fillStyle = '#1f3366';
          ctx.fillRect(mx, my, 2, 5);
          if (my < 224) {
            ctx.fillStyle = '#7c96c4';
            ctx.fillRect(mx, my, 2, 2);
          }
        }
      }

      // 6. Evergreen Pine Ridge Silhouettes
      [22, 54, 88, 128, 496, 534, 574, 612].forEach((tx, idx) => {
        this.drawPixelPineTree(ctx, tx, 316, 26 + (idx % 3) * 8, '#0b1a36', '#16325e', '#b8cae6');
      });

      // 7. Towering Grand Clocktower Centerpiece
      this.drawGrandClocktowerFull(ctx, this.W * 0.5, 316, time, 0.58 + 0.1 * Math.sin(time), true, eff.bloom);

      // 8. Cozy Snowy Village Houses with Animated Flickering & Twinkling Windows
      this.menuHouses.forEach((hb, idx) => {
        // Draw the sneaky Grinch furry green hand emerging cleanly FROM BEHIND House #5's snowy roof!
        if (idx === 5 && grinch && grinch.phase !== 'idle' && grinch.phase !== 'gone') {
          this.renderGrinchArmBehindRoof(ctx, grinch, time);
        }
        const winStates = this.menuWindows[idx];
        this.drawPixelTownhouse(ctx, hb.x, 320, hb.w, hb.h, hb.roof, true, eff.bloom, hb.seed, time, 0.5, winStates);
      });

      // 8.5. Interactive Shiny Christmas Ornament hanging on House #5's snowy roof eave!
      this.renderMenuOrnament(ctx, time, eff, grinch);

      // 9. Cozy Snowy Cobble Ground & Snowdrifts + Plaza Reflections (High)
      for (let gx = 0; gx < this.W; gx += 16) {
        ctx.drawImage(this.atlas.tiles.snow_top, gx, 318);
        ctx.drawImage(this.atlas.tiles.snow_body, gx, 334);
        ctx.drawImage(this.atlas.tiles.snow_body, gx, 350);
      }

      const lFrame = Math.floor(time * 6) % 4;
      if (eff.tier.reflections) {
        const plazaFloor = { type: 'snow', floorY: 319, floorH: 40, platX: 0, platW: this.W, gapCanvas: 0 };
        ctx.fillStyle = 'rgba(186, 230, 253, 0.11)';
        for (let sx = 6; sx < this.W; sx += 28) {
          ctx.fillRect(sx, 320, 14, 1);
          ctx.fillRect(sx + 8, 322, 10, 1);
        }
        [158, 478].forEach((lx) => {
          const spr = this.atlas.props['lantern_lit' + lFrame];
          this.drawReflectedLightPool(ctx, lx, plazaFloor, '#ffd659', '#f59e0b', 18, 28, time, lx);
          this.drawInvertedSpriteReflection(ctx, spr, lx, 318, plazaFloor, time, lx, 0.28);
        });
        this.menuHouses.forEach((hb, idx) => {
          this.drawReflectedLightPool(ctx, hb.x + hb.w * 0.5, plazaFloor, '#f59e0b', '#d97706', Math.round(hb.w * 0.4), 16, time, idx * 3);
        });
      }

      // 10. Foreground Victorian Glowing Street Lanterns + Warm Ember Motes
      const menuAmb = this.getAmbientConfig(eff);
      const menuLanternMotes = menuAmb.moteCount > 0 ? Math.max(2, Math.min(7, Math.ceil(menuAmb.moteCount * 0.2))) : 0;
      [158, 478].forEach((lx, idx) => {
        if (eff.tier.shadows) {
          this.drawPixelShadow(ctx, lx, 319, 7, 0);
        }
        if (eff.bloom) {
          if (eff.tier.halos) {
            this.drawFlickerAmberHalo(ctx, lx, 279, time, lx, 'amber_lg', 'gold_md');
          } else {
            this.drawGlow(ctx, 'amber_md', lx, 279);
          }
        }
        ctx.drawImage(this.atlas.props['lantern_lit' + lFrame], lx - 11, 264);
        if (menuLanternMotes > 0) {
          this.drawWarmMotesInZone(ctx, lx, 294, 18, 42, time, menuLanternMotes, idx + 3, 'ember');
        }
      });

      // 11. Mid & Near Falling Pixel Snowflakes
      this.drawSnow(ctx, eff, 1);
      this.drawSnow(ctx, eff, 2);

      // Smooth fade-in from dark Splash Screen when entering Main Menu
      if (revealBlackAlpha > 0.005) {
        ctx.fillStyle = `rgba(2, 4, 13, ${Math.min(1, revealBlackAlpha).toFixed(3)})`;
        ctx.fillRect(0, 0, this.W, this.H);
      }
    }

    renderGrinchArmBehindRoof(ctx, grinch, time) {
      const t = grinch.t;
      let handX = 562;
      let handY = 206;
      let grabbing = false;

      if (grinch.phase === 'creep') {
        const u = Math.min(1, t / 0.85);
        // Smooth ease-in-out sneaking motion out from behind snowy roof!
        const ease = u < 0.5 ? 2 * u * u : 1 - Math.pow(-2 * u + 2, 2) / 2;
        handX = Math.round(560 - ease * 49); // 560 -> 511
        handY = 205 + Math.round(Math.sin(t * 15) * 1.4);
        grabbing = false;
      } else if (grinch.phase === 'grab') {
        handX = 511;
        handY = 205 + (Math.floor(t * 20) % 2 === 0 ? 1 : 0);
        grabbing = true;
      } else if (grinch.phase === 'retreat') {
        const u = Math.min(1, (t - 1.12) / 0.55);
        const ease = u * u; // swift mischievous YOINK!
        handX = Math.round(511 + ease * 52); // 511 -> 563 (vanishes behind roof!)
        handY = 205;
        grabbing = true;
      }

      const spr = this.sprites.get(grabbing ? 'grinch_hand_grab' : 'grinch_hand_open', 1);
      ctx.drawImage(spr, handX, handY);
    }

    renderMenuOrnament(ctx, time, settings, grinch) {
      const ox = 519;
      const hookY = 208;
      const stolen = grinch && (grinch.phase === 'grab' || grinch.phase === 'retreat' || grinch.phase === 'gone');

      // Charming snow-dusted dark pine bough / brass hook jutting off House #5's snowy gable
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(518, hookY - 1, 22, 4);
      ctx.fillStyle = '#15803d';
      ctx.fillRect(519, hookY, 20, 2);
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(520, hookY - 1, 18, 1); // frost dusting on bough
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(ox, hookY + 2, 1, stolen ? 3 : 5); // golden hanging wire

      if (!stolen) {
        const sway = grinch && grinch.hover ? Math.round(Math.sin(time * 14) * 1) : 0;
        if (settings.bloom) {
          this.drawGlow(ctx, 'gold_sm', ox + sway, hookY + 13);
        }
        const glint = Math.floor(time * 3.2) % 2;
        const spr = this.sprites.get('ornament' + glint, 1);
        ctx.drawImage(spr, ox - 6 + sway, hookY + 6);
      }

      // Snatch burst sparkles right when the Grinch yanks the ornament!
      if (grinch && grinch.sparks && grinch.sparks.length) {
        grinch.sparks.forEach((sp) => {
          if (sp.life <= 0) return;
          ctx.globalAlpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
          ctx.fillStyle = sp.color;
          ctx.fillRect(Math.round(sp.x), Math.round(sp.y), sp.size, sp.size);
        });
        ctx.globalAlpha = 1;
      }
    }

    // =========================================================================
    // WORLD RENDER PIPELINE
    // =========================================================================
    renderWorld(state, settings) {
      const ctx = this.ctx;
      this.enforceCrisp(ctx);
      const eff = this.withEffectiveSettings(settings);
      const level = state.level;
      const camX = Math.round(state.camera.x * 0.5);
      const time = state.time;

      ctx.save();
      if (state.shakeTime > 0) {
        ctx.translate(Math.round((Math.random() - 0.5) * 4), Math.round((Math.random() - 0.5) * 4));
      }

      if (level.theme === 'workshop') {
        this.renderWorkshopInterior(ctx, level, state, eff, time);
      } else if (level.theme === 'clocktower') {
        this.renderClocktowerInterior(ctx, level, state, eff, time, camX);
      } else {
        this.renderExteriorBackground(ctx, level, state, eff, time, camX);
      }

      ctx.save();
      ctx.translate(-camX, 0);

      // Platforms (Tiled 16-bit Surfaces + High-Tier Floor Lacquer / Ice Polish)
      this.renderPlatforms(ctx, level, time, eff.tier);

      // Real-Time Inverted Pixel-Art Floor Reflections (High Preset Only)
      if (eff.tier.reflections) {
        this.renderFloorReflections(ctx, level, state, eff, time);
      }

      // Hidden Clockwork Clue Plaques (Revealed by Felix Sense!)
      this.renderHiddenClues(ctx, level, state.felixSenseTimer > 0, eff, time);

      // Hiding covers (Crates, Barrels, Brick Chimneys)
      this.renderCovers(ctx, level, state.player, time, eff);

      // Environmental Hazards: Pressurized Steam Vents & Falling Ice Blocks
      this.renderSteamVents(ctx, level, time);
      this.renderFallingIce(ctx, level, time);

      // Kevin boost spots
      this.renderBoostSpots(ctx, level, state, time);

      // Interactive Clockwork Puzzle Chambers (Mirror Gears, Key Wing, One-Way Gates, Shadow Lock)
      this.renderClockworkRoom(ctx, level, state, eff, time);

      // Puzzle terminal
      if (level.puzzleTerminal) {
        this.renderPuzzleTerminal(ctx, level.puzzleTerminal, state.puzzleSolved, eff, time);
      }

      // Exit Door
      if (level.exitDoor) {
        this.renderExitDoor(ctx, level.exitDoor, state.puzzleSolved, eff, time);
      }

      // Glowing Victorian Street Lanterns
      level.lanterns.forEach((l) => this.renderLantern(ctx, l, eff, time));

      // Polar Express Silver Sleigh Bell & Ticket Easter Egg (tucked in snowdrift on top ledge)
      this.renderPolarEasterEgg(ctx, level, time, eff);

      // Collectible Winter Letters & Holiday Postcards
      this.renderLetters(ctx, level, time, eff);

      // NPCs (Master Alistair, Kevin, Mrs. Clara)
      level.npcs.forEach((n) => this.renderNPC(ctx, n, eff, time));

      // Collectibles (Animated Gears & Keys)
      level.collectibles.forEach((c) => {
        if (!c.collected) {
          this.renderCollectible(ctx, c, level, state.felixSenseTimer > 0, eff, time);
        }
      });

      // Directional 16-bit Hand-Lantern Cone, Surface Reflections & Trailing Darkness
      this.renderDirectionalLanternShadow(ctx, level, state, eff, time, camX);
      this.renderConeSurfaceReflections(ctx, level, state, eff, time, camX);

      // Post-shadow Readability Pass & Warm Ambient Lit-Zone Motes
      this.renderReadabilityHighlights(ctx, level, state, eff, time);
      this.renderLitZoneMotes(ctx, level, state, eff, time, camX);

      // Shadows of Time
      level.shadows.forEach((s) => this.renderShadowOfTime(ctx, s, time));

      // Companions (Felix & Kevin)
      const felixBubble = state.felixBubbleTimer > 0
        ? { dir: state.felixBubbleDir || 0, t: time }
        : null;
      this.renderFelix(ctx, state.felix, level, state.felixSenseTimer > 0, eff, time, felixBubble);
      if (state.hasKevin) {
        this.renderKevin(ctx, state.kevin, level, eff, time);
      }

      // Player (Mila + Forward Hand-Lantern)
      this.renderMila(ctx, state.player, level, state.warmth, level.storm, eff, time, state.lanternDir);

      // Pixel Particles
      state.particles.forEach((pt) => {
        ctx.globalAlpha = Math.max(0, Math.min(1, pt.life / pt.maxLife));
        ctx.fillStyle = pt.color;
        const sz = Math.max(1, Math.round(pt.size * 0.5));
        ctx.fillRect(Math.round(pt.x * 0.5), Math.round(pt.y * 0.5), sz, sz);
      });
      ctx.globalAlpha = 1;

      ctx.restore();

      // Foreground Falling Pixel Snow & Winter Wind Gusts
      if (level.theme !== 'workshop') {
        this.drawSnow(ctx, eff, 1);
        this.drawSnow(ctx, eff, 2);
      }

      if (state.inWindGust) {
        ctx.fillStyle = 'rgba(216, 238, 255, 0.44)';
        for (let i = 0; i < 14; i++) {
          const wy = Math.round(((i * 25 + time * 115) % 320) + 16);
          const wx = Math.round(640 - ((time * 470 + i * 79) % 760));
          ctx.fillRect(wx, wy, 48, 1);
          ctx.fillRect(wx + 12, wy + 2, 28, 1);
          ctx.fillRect(wx + 28, wy - 2, 16, 1);
        }
      } else if (state.windWarning) {
        // Subtle icy telegraph wisps warning player a sudden blizzard gust is about to surge!
        ctx.fillStyle = 'rgba(125, 211, 252, 0.28)';
        for (let i = 0; i < 7; i++) {
          const wy = Math.round(((i * 44 + time * 55) % 300) + 28);
          const wx = Math.round(640 - ((time * 220 + i * 98) % 700));
          ctx.fillRect(wx, wy, 20, 1);
          ctx.fillRect(wx + 8, wy + 1, 10, 1);
        }
      }

      ctx.restore();
    }

    // =========================================================================
    // COZY GRANDFATHER'S CLOCKMAKER WORKSHOP INTERIOR
    // =========================================================================
    renderWorkshopInterior(ctx, level, state, settings, time) {
      // 1. Warm Timber Wall Paneling with Bayer Dither
      this.drawDitheredSky(ctx, ['#181224', '#221721', '#2c1c1e', '#36211c'], 306);

      // Horizontal wood wallboards
      for (let wy = 16; wy < 305; wy += 16) {
        ctx.fillStyle = 'rgba(10, 6, 12, 0.32)';
        ctx.fillRect(0, wy, this.W, 1);
        ctx.fillStyle = 'rgba(168, 108, 62, 0.08)';
        ctx.fillRect(0, wy + 1, this.W, 1);
      }

      // Cozy oak wainscoting lower wall
      ctx.fillStyle = '#3b2316';
      ctx.fillRect(0, 232, this.W, 74);
      ctx.fillStyle = '#5c3721';
      ctx.fillRect(0, 232, this.W, 3);
      ctx.fillStyle = '#26140c';
      ctx.fillRect(0, 235, this.W, 2);

      // Heavy Vertical Oak Timber Pillars & Ceiling Rafters
      ctx.fillStyle = '#2d190f';
      ctx.fillRect(0, 0, this.W, 14);
      ctx.fillStyle = '#4c2c18';
      ctx.fillRect(0, 12, this.W, 2);
      for (let x = 0; x < this.W; x += 88) {
        ctx.fillStyle = '#24130b';
        ctx.fillRect(x, 0, 12, 305);
        ctx.fillStyle = '#3d2213';
        ctx.fillRect(x + 2, 0, 7, 305);
        ctx.fillStyle = '#57331d';
        ctx.fillRect(x + 2, 0, 2, 305);
      }

      // 2. Large Frosted Arched Window Looking Out at the Snowy Winter Night!
      const winX = 266;
      const winY = 48;
      const winW = 108;
      const winH = 114;
      ctx.save();
      ctx.beginPath();
      ctx.rect(winX, winY, winW, winH);
      ctx.clip();
      // Snowy winter sky visible outside window (reflects active Time-of-Day)
      const winTod = this.getAtmosphereState(settings);
      const winBands = this.getSkyBandsForAtmosphere(winTod, ['#070e24', '#0f1c42']);
      ctx.fillStyle = winBands[0] || '#070e24';
      ctx.fillRect(winX, winY, winW, 50);
      ctx.fillStyle = winBands[winBands.length - 1] || '#0f1c42';
      ctx.fillRect(winX, winY + 50, winW, 64);
      if (winTod.mode !== 'morning') {
        this.drawPixelMoon(ctx, winX + 82, winY + 26, winBands[0] || '#070e24', false);
      } else {
        this.drawPixelCircle(ctx, winX + 82, winY + 26, 9, '#fff5bf');
      }
      // Distant Clocktower silhouette framed through workshop window!
      this.drawGrandClocktowerDistant(ctx, winX + 42, winY + 132, time, 0.25, false);
      // Live snowfall outside window
      this.drawSnow(ctx, settings, 0);
      this.drawSnow(ctx, settings, 1);
      ctx.restore();

      // Frosted ice filigree in window corners
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.fillRect(winX + 2, winY + 2, 12, 3);
      ctx.fillRect(winX + 2, winY + 5, 6, 4);
      ctx.fillRect(winX + winW - 14, winY + 2, 12, 3);
      ctx.fillRect(winX + 2, winY + winH - 6, 14, 4);
      ctx.fillRect(winX + winW - 16, winY + winH - 6, 14, 4);

      // Ornate Timber Window Frame & Mullions
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(winX - 4, winY - 4, winW + 8, 4);
      ctx.fillRect(winX - 4, winY + winH, winW + 8, 6);
      ctx.fillRect(winX - 4, winY, 4, winH);
      ctx.fillRect(winX + winW, winY, 4, winH);
      ctx.fillStyle = '#6b3e20';
      ctx.fillRect(winX - 3, winY - 3, winW + 6, 3);
      ctx.fillRect(winX - 3, winY + winH, winW + 6, 4);
      ctx.fillRect(winX - 3, winY, 3, winH);
      ctx.fillRect(winX + winW, winY, 3, winH);
      // Window cross-mullions
      ctx.fillStyle = '#5c341a';
      ctx.fillRect(winX + 52, winY, 4, winH);
      ctx.fillRect(winX, winY + 54, winW, 4);
      ctx.fillStyle = '#9a613a';
      ctx.fillRect(winX - 5, winY + winH + 1, winW + 10, 2); // window sill

      // 3. Wall Clocks & Smooth Bresenham-Pixel Brass Pendulums!
      const pendMult = Math.max(0.2, Math.min(4, Number(settings && settings.debug && settings.debug.pendulumSpeed) || 1));
      [212, 424, 514].forEach((px, idx) => {
        // Ornate wall clock case
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(px - 14, 22, 28, 32);
        ctx.fillStyle = '#4c2b15';
        ctx.fillRect(px - 13, 23, 26, 30);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(px - 11, 24, 22, 2);
        // Mini pixel clockface
        this.drawPixelCircle(ctx, px, 38, 8, '#ffd659');
        this.drawPixelCircle(ctx, px, 38, 6, '#fff6dc');
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(px, 34, 1, 5);
        ctx.fillRect(px, 38, 4, 1);

        // Swinging pendulum drawn with crisp integer Bresenham pixel line!
        const swing = Math.sin(time * pendMult * (1.8 + idx * 0.25) + idx) * 0.24;
        const rodLen = 54 + idx * 8;
        const bobX = px + Math.sin(swing) * rodLen;
        const bobY = 52 + Math.cos(swing) * rodLen;
        this.drawPixelLine(ctx, px, 52, bobX, bobY, '#d99b26', 2);
        this.drawPixelCircle(ctx, bobX, bobY, 7, '#090d1e');
        this.drawPixelCircle(ctx, bobX, bobY, 6, '#f59e0b');
        this.drawPixelCircle(ctx, bobX - 1, bobY - 1, 3, '#fff5bf');
      });

      // Decorative Wall Shelf with Tiny Jars, Blueprints & Miniature Gears (left-upper)
      ctx.fillStyle = '#3b2112';
      ctx.fillRect(102, 134, 96, 5);
      ctx.fillStyle = '#7a4726';
      ctx.fillRect(102, 134, 96, 2);
      // Tiny workshop clutter props on wall shelf
      ctx.fillStyle = '#38bdf8';
      ctx.fillRect(110, 124, 6, 10); // oil bottle
      ctx.fillStyle = '#d63644';
      ctx.fillRect(122, 126, 12, 8); // red clockmaker ledger
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(142, 122, 10, 12); // brass metronome
      ctx.fillStyle = '#fff6dc';
      ctx.fillRect(162, 128, 22, 6); // rolled scrolls

      // 4. Crackling Stone & Brick Hearth Fireplace (Left)
      const fx = 16;
      const fy = 192;
      // Warm glowing hearth halo (flickering enhanced amber glow on High)
      if (settings.bloom) {
        if (settings.tier && settings.tier.halos) {
          this.drawFlickerAmberHalo(ctx, fx + 36, 272, time, 1.4, 'amber_lg', 'gold_md');
        } else {
          this.drawGlow(ctx, 'amber_lg', fx + 36, 272);
        }
      }
      // Stone chimney breast
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(fx, fy, 74, 113);
      ctx.fillStyle = '#38221e';
      ctx.fillRect(fx + 2, fy + 2, 70, 111);
      // Brick texture
      for (let by = fy + 6; by < 302; by += 7) {
        const off = ((by / 7) | 0) % 2 === 0 ? 0 : 6;
        for (let bx = fx + 4 + off; bx < fx + 64; bx += 14) {
          ctx.fillStyle = '#523029';
          ctx.fillRect(bx, by, 11, 5);
          ctx.fillStyle = '#6b3e33';
          ctx.fillRect(bx, by, 10, 1);
        }
      }
      // Oak Mantelpiece + Festive Pine Garland + Red Stockings!
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(fx - 4, fy + 30, 82, 8);
      ctx.fillStyle = '#7a4726';
      ctx.fillRect(fx - 3, fy + 31, 80, 6);
      ctx.fillStyle = '#ab6f40';
      ctx.fillRect(fx - 3, fy + 31, 80, 2);
      // Festive evergreen garland draped on mantel
      ctx.fillStyle = '#15803d';
      for (let gx = fx + 2; gx < fx + 70; gx += 6) {
        ctx.fillRect(gx, fy + 37, 5, 3);
        ctx.fillStyle = gx % 12 === 0 ? '#ffd659' : '#d63644';
        ctx.fillRect(gx + 2, fy + 38, 1, 1);
        ctx.fillStyle = '#15803d';
      }
      // Two tiny festive stockings hanging on fireplace mantel
      [fx + 10, fx + 54].forEach((sx) => {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(sx, fy + 40, 6, 2);
        ctx.fillStyle = '#d63644';
        ctx.fillRect(sx + 1, fy + 42, 4, 6);
        ctx.fillRect(sx + 1, fy + 46, 6, 3);
      });
      // Firebox opening + Burning Logs + 4-Frame Pixel Hearth Fire
      ctx.fillStyle = '#0c0708';
      ctx.fillRect(fx + 16, fy + 56, 42, 57);
      // Charred timber logs
      ctx.fillStyle = '#4c2b15';
      ctx.fillRect(fx + 22, 297, 30, 6);
      ctx.fillStyle = '#7a4726';
      ctx.fillRect(fx + 26, 294, 22, 4);
      // Animated 4-frame crackling fire
      const fIdx = Math.floor(time * 9) % 4;
      const fH = [18, 22, 16, 20][fIdx];
      const fSway = [0, 1, -1, 1][fIdx];
      ctx.fillStyle = '#d63644';
      ctx.fillRect(fx + 26 + fSway, 298 - fH, 22, fH);
      ctx.fillRect(fx + 29 + fSway, 294 - fH, 16, 6);
      ctx.fillStyle = '#f59e0b';
      ctx.fillRect(fx + 29 + fSway, 299 - Math.floor(fH * 0.8), 16, Math.floor(fH * 0.8));
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(fx + 32, 299 - Math.floor(fH * 0.55), 10, Math.floor(fH * 0.55));
      ctx.fillStyle = '#fff5bf';
      ctx.fillRect(fx + 35, 293, 4, 6);
      // Rising pixel hearth ember
      const emY = 278 - Math.floor((time * 24) % 24);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(fx + 34 + Math.round(Math.sin(time * 6) * 4), emY, 1, 1);

      // 5. Cozy Crimson & Gold Woven Rug across Floor & Felix's Velvet Cushion
      ctx.fillStyle = '#941c2c';
      ctx.fillRect(88, 302, 118, 3);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(92, 302, 110, 1);
      // Felix's plush cushion near hearth
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(94, 299, 20, 6);
      ctx.fillStyle = '#d63644';
      ctx.fillRect(95, 300, 18, 4);
      ctx.fillStyle = '#ffd659';
      ctx.fillRect(95, 302, 18, 1);

      // 6. Cluttered Background Clockmaker Workbenches (spaced cleanly from Gear Bench console)
      [216, 366].forEach((bx, idx) => {
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 1, 276, 92, 29);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(bx, 277, 90, 6);
        ctx.fillStyle = '#ab6f40';
        ctx.fillRect(bx, 277, 90, 2);
        // Legs & cross-shelf
        ctx.fillStyle = '#4c2b15';
        ctx.fillRect(bx + 5, 283, 6, 22);
        ctx.fillRect(bx + 79, 283, 6, 22);
        ctx.fillRect(bx + 11, 294, 68, 4);
        // Blueprint scroll + Spinning brass cog + tiny lamp
        ctx.fillStyle = '#38bdf8';
        ctx.fillRect(bx + 10, 273, 24, 4);
        ctx.fillStyle = '#e0f2fe';
        ctx.fillRect(bx + 12, 274, 18, 2);
        if (settings.bloom && settings.tier && settings.tier.halos) {
          this.drawFlickerAmberHalo(ctx, bx + 54, 269, time, bx, 'amber_sm', 'gold_sm');
          this.drawFlickerAmberHalo(ctx, bx + 75, 269, time, bx + 9, 'amber_sm', 'gold_sm');
        }
        this.drawPixelGear(ctx, bx + 54, 269, 'xs', time * (idx === 0 ? 0.6 : -0.5));
        // Tiny warm bench candle
        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(bx + 74, 271, 3, 6);
        ctx.fillStyle = Math.floor(time * 8) % 2 === 0 ? '#ffd659' : '#f59e0b';
        ctx.fillRect(bx + 75, 268, 2, 3);
      });

      // Warm Hearth Embers & Brass Workshop Dust Motes
      const wsAmb = this.getAmbientConfig(settings);
      if (wsAmb.moteCount > 0) {
        this.drawWarmMotesInZone(ctx, fx + 37, 294, 24, 96, time, Math.max(4, Math.round(wsAmb.moteCount * 0.45)), 7, 'ember');
        this.drawWarmMotesInZone(ctx, 340, 294, 195, 165, time, wsAmb.moteCount, 13, 'brass');
      }
    }

    // =========================================================================
    // LAYERED PARALLAX EXTERIOR BACKGROUNDS (Streets, Bazaar, Icy Rooftops)
    // =========================================================================
    renderExteriorBackground(ctx, level, state, settings, time, camX) {
      const litCount = level.lanterns.filter((l) => l.lit).length;
      const litRatio = level.lanterns.length ? litCount / level.lanterns.length : 0.5;
      const isRooftops = level.id === 'rooftops';
      const isBazaar = level.id === 'bazaar';

      // Layer 0: Bayer-Dithered Sky (responds to lanterns + Admin Time-of-Day/Dawn controls)
      const defaultBands = isRooftops
        ? ['#040714', '#081029', '#0e1940', '#162559', '#1e326e']
        : litRatio > 0.5
        ? ['#060b1d', '#0b1433', '#12204d', '#1b2e66']
        : ['#040814', '#081026', '#0e183a', '#152350'];
      const extTod = this.getAtmosphereState(settings);
      const bands = this.getSkyBandsForAtmosphere(extTod, defaultBands);
      this.drawDitheredSky(ctx, bands);
      this.drawAtmosphereHorizon(ctx, extTod, 310);

      // Shimmering Aurora high above the Icy Rooftops!
      if (isRooftops && extTod.mode !== 'morning') {
        this.drawPixelAurora(ctx, time, camX * 0.08);
      }

      // Twinkling Pixel Stars & Moon
      if (extTod.mode !== 'morning') {
        this.drawTwinklingStars(ctx, time, camX * 0.06);
        this.drawPixelMoon(ctx, 520 - camX * 0.03, isRooftops ? 46 : 56, bands[1], settings.bloom);
      }

      // Far falling snow behind mountains
      this.drawSnow(ctx, settings, 0);

      // Layer 1 (0.12x Parallax): Snow-Capped Alpine Mountain Silhouettes
      const mOff = Math.round(camX * 0.12);
      const mBase = isRooftops ? 295 : 275;
      for (let mx = 0; mx < this.W; mx += 2) {
        const wx = mx + mOff;
        const p1 = Math.abs((wx % 220) - 110) * 0.44;
        const p2 = Math.abs(((wx * 1.4) % 150) - 75) * 0.25;
        const my = Math.round(mBase - p1 - p2);
        ctx.fillStyle = '#0c1633';
        ctx.fillRect(mx, my, 2, this.H - my);
        if (my < mBase - 42) {
          ctx.fillStyle = '#243a70';
          ctx.fillRect(mx, my, 2, 4);
        }
      }

      // Rooftops Layer 1.5: Distant Glowing Winter Town Vista Below!
      if (isRooftops) {
        const vOff = Math.round(camX * 0.18);
        ctx.fillStyle = '#091129';
        ctx.fillRect(0, 248, this.W, 112);
        // Tiny silhouette rooftops & warm twinkling village windows below
        for (let i = 0; i < 20; i++) {
          const rx = ((i * 52 - (vOff % 52) - 52) + 1040) % 720 - 40;
          const rh = 30 + ((i * 19) % 34);
          ctx.fillStyle = '#0e193a';
          ctx.fillRect(rx, 340 - rh, 44, rh + 20);
          ctx.fillStyle = '#192a59';
          ctx.fillRect(rx - 2, 340 - rh, 48, 3);
        }
        this.distantLights.forEach((dl) => {
          const lx = ((dl.x - vOff) % 760 + 760) % 760 - 40;
          const tw = Math.sin(time * 1.5 + dl.phase) > -0.6;
          if (!tw) return;
          ctx.fillStyle = dl.w === 3 ? '#ffd659' : '#f59e0b';
          ctx.fillRect(lx, dl.y, dl.w, dl.h);
        });
      }

      // Layer 2 (0.20x - 0.28x Parallax): The Grand Clocktower Towering on the Hilltop Ahead!
      if (isRooftops) {
        const towerX = 515 - camX * 0.24;
        this.drawGrandClocktowerFull(ctx, towerX, 326, time, litRatio * 0.7, true, settings.bloom);
      } else {
        const towerX = (isBazaar ? 535 : 500) - camX * 0.16;
        this.drawGrandClocktowerDistant(ctx, towerX, 266, time, litRatio * 0.65, settings.bloom);
      }

      // Layer 3 (0.45x Parallax): Detailed Storybook European Winter Houses!
      const pRate = isRooftops ? 0.5 : 0.44;
      const parallaxOffset = Math.round(camX * pRate);
      const step = 114;
      const firstTile = Math.floor(parallaxOffset / step) - 1;
      for (let i = firstTile; i < firstTile + 8; i++) {
        const hx = i * step - parallaxOffset;
        const seed = i * 37 + 11;
        const hHeight = isRooftops ? 96 + (Math.abs(seed) % 38) : 76 + (Math.abs(seed) % 32);
        const roofH = 30 + (Math.abs(seed) % 10);
        const baseY = isRooftops ? 364 : 310;
        const isWarmed =
          level.lanterns.some((l) => l.lit && Math.abs(Math.round(l.x * 0.5) - camX - (hx + 46)) < 200) ||
          (isBazaar && Math.abs(hx - (572 - camX)) < 140);
        this.drawPixelTownhouse(ctx, hx, baseY, 92, hHeight, roofH, isWarmed, settings.bloom, seed, time, isRooftops ? -1.4 : -0.5);
      }

      // Layer 4 (0.72x Parallax): Midground Snowy Pines, Wrought-Iron Fences & Snowmen (Streets / Bazaar)
      if (!isRooftops) {
        const midOff = Math.round(camX * 0.72);
        const mStep = 156;
        const mFirst = Math.floor(midOff / mStep) - 1;
        for (let i = mFirst; i < mFirst + 6; i++) {
          const mx = i * mStep - midOff;
          // Snowy evergreen pine tree
          this.drawPixelPineTree(ctx, mx + 22, 310, 34 + (Math.abs(i) % 2) * 8, '#0b1d3b', '#163866', '#dce8fb');
          // Decorative wrought-iron winter garden fence segment
          ctx.fillStyle = '#0c132b';
          ctx.fillRect(mx + 48, 294, 48, 2);
          ctx.fillRect(mx + 48, 304, 48, 2);
          for (let fx = mx + 50; fx < mx + 96; fx += 8) {
            ctx.fillRect(fx, 289, 2, 21);
            ctx.fillStyle = '#ffffff';
            ctx.fillRect(fx, 288, 2, 2);
            ctx.fillStyle = '#0c132b';
          }
          // Cute pixel snowman on alternating blocks!
          if (Math.abs(i) % 2 === 1) {
            const smx = mx + 122;
            this.drawPixelCircle(ctx, smx, 304, 6, '#dce8fb');
            this.drawPixelCircle(ctx, smx, 295, 4, '#ffffff');
            ctx.fillStyle = '#d63644';
            ctx.fillRect(smx - 4, 298, 8, 2); // scarf
            ctx.fillRect(smx + 2, 300, 2, 3);
            ctx.fillStyle = '#f59e0b';
            ctx.fillRect(smx + 3, 295, 3, 1); // carrot nose!
            ctx.fillStyle = '#090d1e';
            ctx.fillRect(smx + 1, 293, 1, 1);
            ctx.fillRect(smx - 4, 289, 8, 2); // tiny top hat
            ctx.fillRect(smx - 3, 286, 6, 3);
          }
        }
      }

      // Old Bazaar Showpiece: Festive Overhead Fairy-Light Garlands & Mrs. Clara's Bakery!
      if (isBazaar) {
        ctx.save();
        ctx.translate(-camX, 0);

        // Overhead Festive String Lights spanning the Bazaar!
        for (let gx = 100; gx < 1340; gx += 180) {
          const x1 = gx;
          const x2 = gx + 180;
          const cordY = 176;
          // Crisp pixel catenary swag curve
          for (let px = x1; px <= x2; px += 2) {
            const t = (px - x1) / 180;
            const sag = Math.round(Math.sin(t * Math.PI) * 18);
            ctx.fillStyle = '#1e293b';
            ctx.fillRect(px, cordY + sag, 2, 1);
            if ((px - x1) % 18 === 0 && px > x1 && px < x2) {
              const bCols = ['#ffd659', '#ff7482', '#5eead4', '#f59e0b'];
              const ci = Math.floor((px / 18 + Math.floor(time * 2)) % bCols.length);
              const bulbCol = litRatio > 0.25 ? bCols[ci] : '#334155';
              ctx.fillStyle = bulbCol;
              ctx.fillRect(px, cordY + sag + 1, 2, 2);
              if (litRatio > 0.25 && settings.bloom && (px - x1) % 36 === 0) {
                this.drawGlow(ctx, 'gold_sm', px + 1, cordY + sag + 2);
              }
            }
          }
        }

        // MRS. CLARA'S COZY GINGERBREAD BAKERY (world x = 1145 -> screen 572)
        const bx = 572;
        const by = 310;
        if (settings.bloom) {
          this.drawGlow(ctx, 'amber_lg', bx, by - 36);
        }
        // Timber bakery structure
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 56, by - 80, 112, 80);
        ctx.fillStyle = '#4f2c1b';
        ctx.fillRect(bx - 54, by - 78, 108, 78);
        // Cream plaster upper wall + timber framing
        ctx.fillStyle = '#d9c298';
        ctx.fillRect(bx - 52, by - 76, 104, 24);
        ctx.fillStyle = '#3b2112';
        ctx.fillRect(bx - 54, by - 52, 108, 3);
        ctx.fillRect(bx - 54, by - 78, 4, 78);
        ctx.fillRect(bx + 50, by - 78, 4, 78);
        // Snowy pitched roof & smoking chimney
        this.drawChimneySmoke(ctx, bx + 36, by - 96, time, -0.4);
        ctx.fillStyle = '#6b2c2c';
        ctx.fillRect(bx + 30, by - 95, 12, 18);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx + 29, by - 97, 14, 3);
        ctx.fillStyle = '#2d1a14';
        ctx.fillRect(bx - 60, by - 84, 120, 7);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 60, by - 87, 120, 4);
        ctx.fillStyle = '#b8cae6';
        ctx.fillRect(bx - 60, by - 83, 120, 2);

        // Festive Bakery Signboard with Tiny Pixel Gingerbread Emblem
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 30, by - 73, 60, 14);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(bx - 29, by - 72, 58, 12);
        ctx.fillStyle = '#7a2520';
        ctx.fillRect(bx - 27, by - 70, 54, 8);
        // Cute mini pixel cookie icon in center of sign
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx - 3, by - 69, 6, 6);
        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(bx - 1, by - 68, 2, 1);
        ctx.fillRect(bx - 1, by - 66, 2, 1);
        // Decorative brass dots flanking sign
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(bx - 22, by - 67, 14, 2);
        ctx.fillRect(bx + 8, by - 67, 14, 2);

        // Red-and-Cream Scalloped Bakery Awning
        for (let s = 0; s < 8; s++) {
          const sx = bx - 56 + s * 14;
          ctx.fillStyle = s % 2 === 0 ? '#d63644' : '#fff6dc';
          ctx.fillRect(sx, by - 54, 14, 12);
          ctx.fillStyle = s % 2 === 0 ? '#941c2c' : '#d9c298';
          ctx.fillRect(sx + 2, by - 42, 10, 2);
        }
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 56, by - 56, 112, 2);

        // Warm Glowing Arched Bakery Window Filled with Pastries & Hearth Oven!
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 42, by - 38, 84, 30);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(bx - 40, by - 36, 80, 26);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(bx - 38, by - 34, 76, 22);
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(bx - 32, by - 32, 64, 12);
        // Pastry shelf & pixel gingerbread cookies inside window!
        ctx.fillStyle = '#6b3e20';
        ctx.fillRect(bx - 38, by - 16, 76, 3);
        [-28, -14, 0, 14, 28].forEach((cxOff) => {
          ctx.fillStyle = '#9a4c18';
          ctx.fillRect(bx + cxOff - 3, by - 22, 6, 6);
          ctx.fillStyle = '#fff6dc';
          ctx.fillRect(bx + cxOff - 1, by - 20, 2, 1);
        });
        // Bakery wooden counter ledge
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(bx - 46, by - 8, 92, 8);
        ctx.fillStyle = '#ab6f40';
        ctx.fillRect(bx - 46, by - 8, 92, 2);

        ctx.restore();
      }
    }

    // =========================================================================
    // GRAND CLOCKTOWER INTERIOR (Vaulted Gothic Cathedral & Giant Clockwork!)
    // =========================================================================
    renderClocktowerInterior(ctx, level, state, settings, time, camX) {
      const litCount = level.lanterns.filter((l) => l.lit).length;
      const awake = state.puzzleSolved || litCount >= 3;

      // 1. Vaulted Gothic Interior Backdrop
      this.drawDitheredSky(
        ctx,
        state.puzzleSolved
          ? ['#181938', '#25244d', '#382a45', '#4f3335']
          : ['#080c1c', '#0e152e', '#151e3f', '#1c2752']
      );

      // 2. Tall Gothic Lancet Windows (Parallax 0.25x) showing Snowy Night Outside!
      const wOff = Math.round(camX * 0.25);
      for (let x = 30; x < 920; x += 170) {
        const wx = x - (wOff % 170);
        // Pointed Gothic window niche
        ctx.fillStyle = '#070b18';
        ctx.fillRect(wx, 44, 48, 220);
        ctx.fillRect(wx + 6, 30, 36, 16);
        ctx.fillRect(wx + 14, 20, 20, 12);
        // Night sky glass or Dawn/Morning/Restored window light!
        const ctTod = this.getAtmosphereState(settings);
        const warmGlass = state.puzzleSolved || ctTod.mode === 'dawn' || ctTod.mode === 'morning';
        ctx.fillStyle = warmGlass ? (ctTod.mode === 'morning' ? '#60a5fa' : '#f59e0b') : ctTod.mode === 'dusk' ? '#4a2b4a' : '#0f1c42';
        ctx.fillRect(wx + 4, 48, 40, 212);
        ctx.fillRect(wx + 10, 34, 28, 16);
        ctx.fillRect(wx + 17, 24, 14, 12);
        if (warmGlass) {
          ctx.fillStyle = ctTod.mode === 'morning' ? '#dbeafe' : '#ffd659';
          ctx.fillRect(wx + 10, 54, 28, 180);
        }
        // Lead gothic tracery mullions
        ctx.fillStyle = '#151e3f';
        ctx.fillRect(wx + 23, 24, 2, 236);
        for (let my = 80; my < 240; my += 44) {
          ctx.fillRect(wx + 4, my, 40, 2);
        }
      }

      // 3. Giant Swinging Cathedral Pendulum in Background Shaft
      const ctPendMult = Math.max(0.2, Math.min(4, Number(settings && settings.debug && settings.debug.pendulumSpeed) || 1));
      const pendX = Math.round(350 - camX * 0.3);
      const pSwing = Math.sin(time * ctPendMult * (state.puzzleSolved ? 1.8 : 0.45)) * (state.puzzleSolved ? 0.32 : 0.08);
      const pbX = pendX + Math.sin(pSwing) * 195;
      const pbY = Math.cos(pSwing) * 195;
      this.drawPixelLine(ctx, pendX, 0, pbX, pbY, '#8c5614', 4);
      this.drawPixelLine(ctx, pendX, 0, pbX, pbY, '#d99b26', 2);
      this.drawPixelCircle(ctx, pbX, pbY, 18, '#090d1e');
      this.drawPixelCircle(ctx, pbX, pbY, 16, '#b5630a');
      this.drawPixelCircle(ctx, pbX, pbY, 12, '#ffd659');
      this.drawPixelCircle(ctx, pbX - 3, pbY - 3, 4, '#fff5bf');

      // 4. Vertical Iron Counterweight Chains (Parallax 0.35x)
      const cOff = Math.round(camX * 0.35);
      for (let cx = 80; cx < 820; cx += 195) {
        const px = cx - (cOff % 195);
        for (let cy = 0; cy < this.H; cy += 8) {
          const shift = Math.floor(time * ctPendMult * (state.puzzleSolved ? 18 : 2)) % 8;
          ctx.fillStyle = '#334155';
          ctx.fillRect(px, cy + shift, 4, 5);
          ctx.fillStyle = '#64748b';
          ctx.fillRect(px + 1, cy + shift + 1, 2, 3);
        }
      }

      // 5. Colossal Interlocking Pre-Baked Pixel Gears (ZERO blurry rotation!)
      const gearSpeed = state.puzzleSolved ? 0.55 : 0.06;
      const bgGears = [
        [145, 130, 'lg', 1.0],
        [250, 185, 'md', -1.4],
        [355, 125, 'lg', 0.85],
        [515, 175, 'lg', -1.05],
        [615, 95, 'md', 1.5]
      ];
      bgGears.forEach(([gx, gy, sz, mult], idx) => {
        const px = gx - camX * 0.25;
        if (settings.bloom && settings.tier && settings.tier.halos) {
          this.drawFlickerAmberHalo(ctx, px, gy, time, idx * 2.1, 'amber_md', 'gold_sm');
        }
        this.drawPixelGear(ctx, px, gy, sz, time * gearSpeed * mult);
      });

      // 6. Gothic Stone Buttress Columns (Parallax 0.45x)
      for (let x = 0; x < 920; x += 148) {
        const px = Math.round(x - ((camX * 0.45) % 148));
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(px - 1, 0, 18, this.H);
        ctx.fillStyle = '#131b36';
        ctx.fillRect(px, 0, 16, this.H);
        ctx.fillStyle = '#222f59';
        ctx.fillRect(px + 2, 0, 4, this.H);
        // Horizontal stone collar bands
        for (let by = 36; by < this.H; by += 56) {
          ctx.fillStyle = '#34457a';
          ctx.fillRect(px - 2, by, 20, 4);
        }
      }

      // 7. MONUMENTAL GREAT CLOCKFACE SUMMIT WINDOW (top right!)
      const dialX = Math.round(1110 - camX);
      const dialY = 88;
      if (settings.bloom && awake) {
        this.drawGlow(ctx, 'gold_xl', dialX, dialY);
      }
      this.drawPixelCircle(ctx, dialX, dialY, 68, '#090d1e');
      this.drawPixelCircle(ctx, dialX, dialY, 66, '#d99b26');
      this.drawPixelRing(ctx, dialX, dialY, 66, 61, '#ffd659');
      this.drawPixelCircle(ctx, dialX, dialY, 60, state.puzzleSolved ? '#422814' : awake ? '#2a1d18' : '#0f1a38');
      this.drawPixelRing(ctx, dialX, dialY, 58, 54, state.puzzleSolved ? '#ffd659' : '#25386b');

      // Stained-glass radial pixel tracery spokes
      for (let s = 0; s < 8; s++) {
        const a = (s * Math.PI) / 4;
        this.drawPixelLine(
          ctx,
          dialX,
          dialY,
          dialX + Math.cos(a) * 56,
          dialY + Math.sin(a) * 56,
          state.puzzleSolved ? '#b5630a' : '#1b2b57',
          2
        );
      }
      this.drawPixelGear(ctx, dialX, dialY, 'md', time * (state.puzzleSolved ? 0.45 : 0.04));

      // Crisp Pixel Hour Markers around the Great Dial
      ctx.fillStyle = '#fff5bf';
      ctx.fillRect(dialX - 4, dialY - 52, 3, 9);
      ctx.fillRect(dialX + 1, dialY - 52, 3, 9);
      ctx.fillRect(dialX + 43, dialY - 2, 9, 4);
      ctx.fillRect(dialX - 2, dialY + 43, 4, 9);
      ctx.fillRect(dialX - 52, dialY - 2, 9, 4);

      // Monumental Golden Clock Hands!
      const hAng = state.puzzleSolved ? 0 : -0.25 + Math.sin(time * 2.2) * 0.03;
      this.drawPixelLine(ctx, dialX, dialY, dialX + Math.sin(hAng) * 44, dialY - Math.cos(hAng) * 44, '#ffd659', 3);
      this.drawPixelLine(ctx, dialX, dialY, dialX + (state.puzzleSolved ? 0 : -24), dialY - (state.puzzleSolved ? 30 : 12), '#d63644', 3);
      this.drawPixelCircle(ctx, dialX, dialY, 5, '#fff5bf');

      // Warm Floating Brass Clockwork Motes inside the Grand Shaft
      const ctAmb = this.getAmbientConfig(settings);
      if (ctAmb.moteCount > 0) {
        this.drawWarmMotesInZone(ctx, 320, 290, 260, 230, time, ctAmb.moteCount, 29, 'brass');
      }
    }

    // =========================================================================
    // TILED 16-BIT PIXEL ART PLATFORMS
    // =========================================================================
    renderPlatforms(ctx, level, time, tier = null) {
      const T = this.atlas.tiles;
      const showPolish = Boolean(tier && tier.reflections);
      const REFLECTIVE_SET = {
        wood: 'rgba(255, 224, 178, 0.14)',
        brass_beam: 'rgba(255, 232, 163, 0.18)',
        gear_plat: 'rgba(255, 232, 163, 0.16)',
        roof_ice: 'rgba(224, 242, 254, 0.22)',
        fragile_ice: 'rgba(224, 242, 254, 0.18)',
        cobble: 'rgba(186, 230, 253, 0.13)',
        snow: 'rgba(186, 230, 253, 0.13)',
        snow_ledge: 'rgba(186, 230, 253, 0.12)',
        stone: 'rgba(186, 230, 253, 0.12)',
        roof_snow: 'rgba(186, 230, 253, 0.12)',
        tower_stone: 'rgba(191, 219, 254, 0.12)'
      };

      level.platforms.forEach((p) => {
        const py = p.baseY !== undefined ? p.baseY + Math.sin(time * (p.speed || 1.5)) * (p.moveY || 0) : p.y;
        p.currentY = py;

        const px = Math.round(p.x * 0.5);
        const ipy = Math.round(py * 0.5);
        const pw = Math.round(p.w * 0.5);
        const ph = Math.round(p.h * 0.5);

        if (p.type === 'wood') {
          this.tileFillRect(ctx, T.wood_top, px, ipy, pw, Math.min(16, ph));
          if (ph > 16) this.tileFillRect(ctx, T.wood_body, px, ipy + 16, pw, ph - 16);
        } else if (p.type === 'shelf') {
          this.tileFillRect(ctx, T.shelf, px, ipy, pw, Math.min(10, ph));
          // Ornate wrought-iron scroll brackets under shelf ends
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px + 4, ipy + ph, 3, 6);
          ctx.fillRect(px + 7, ipy + ph, 3, 3);
          ctx.fillRect(px + pw - 7, ipy + ph, 3, 6);
          ctx.fillRect(px + pw - 10, ipy + ph, 3, 3);
        } else if (p.type === 'awning') {
          this.tileFillRect(ctx, T.awning, px, ipy - 2, pw, 12);
        } else if (p.type === 'fragile_ice') {
          if (p.broken) {
            // Faint frosty silhouette showing where fragile ice will refreeze
            ctx.fillStyle = 'rgba(125, 211, 252, 0.2)';
            for (let sx = px; sx < px + pw; sx += 6) {
              ctx.fillRect(sx, ipy, 3, 2);
            }
          } else {
            const shakeX = p.crackTimer > 0.25 ? (Math.floor(time * 36) % 2 === 0 ? -1 : 1) : 0;
            const stage = p.crackTimer > 0.55 ? 2 : p.crackTimer > 0.18 ? 1 : 0;
            this.tileFillRect(ctx, T['fragile_ice' + stage], px + shakeX, ipy, pw, Math.min(12, ph));
            // Tiny hanging crystals under fragile slab
            ctx.fillStyle = '#bae6fd';
            for (let ix = px + 4; ix < px + pw - 4; ix += 10) {
              ctx.fillRect(ix + shakeX, ipy + Math.min(12, ph), 2, 3);
            }
          }
        } else if (p.type === 'roof_ice') {
          this.tileFillRect(ctx, T.roof_ice_top, px, ipy, pw, Math.min(16, ph));
          if (ph > 16) this.tileFillRect(ctx, T.roof_snow_body, px, ipy + 16, pw, ph - 16);
          // Hanging crystal pixel icicles along glazed ice edge!
          this.tileFillRect(ctx, T.icicles, px + 2, ipy + 8, Math.max(0, pw - 4), 10);
          // Traveling crisp ice specular sparkle!
          const glintX = px + 6 + (Math.floor(time * 42) % Math.max(16, pw - 14));
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(glintX, ipy + 1, 6, 1);
          ctx.fillRect(glintX + 2, ipy, 2, 3);
        } else if (p.type === 'roof_snow') {
          this.tileFillRect(ctx, T.roof_snow_top, px, ipy, pw, Math.min(16, ph));
          if (ph > 16) this.tileFillRect(ctx, T.roof_snow_body, px, ipy + 16, pw, ph - 16);
        } else if (p.type === 'cobble') {
          this.tileFillRect(ctx, T.cobble_top, px, ipy, pw, Math.min(16, ph));
          if (ph > 16) this.tileFillRect(ctx, T.cobble_body, px, ipy + 16, pw, ph - 16);
        } else if (p.type === 'tower_stone') {
          this.tileFillRect(ctx, T.tower_stone_top, px, ipy, pw, Math.min(16, ph));
          if (ph > 16) this.tileFillRect(ctx, T.tower_stone_body, px, ipy + 16, pw, ph - 16);
        } else if (p.type === 'brass_beam' || p.type === 'gear_plat') {
          this.tileFillRect(ctx, T.brass_beam, px, ipy, pw, Math.min(10, ph));
          // End brass caps / spinning side cogs on moving gear platforms!
          if (p.type === 'gear_plat') {
            this.drawPixelGear(ctx, px + 4, ipy + 5, 'xs', time * 0.9);
            this.drawPixelGear(ctx, px + pw - 4, ipy + 5, 'xs', -time * 0.9);
          } else {
            ctx.fillStyle = '#ffd659';
            ctx.fillRect(px, ipy, 2, ph);
            ctx.fillRect(px + pw - 2, ipy, 2, ph);
          }
        } else {
          // snow, snow_ledge, stone
          this.tileFillRect(ctx, T.snow_top, px, ipy, pw, Math.min(16, ph));
          if (ph > 16) this.tileFillRect(ctx, T.snow_body, px, ipy + 16, pw, ph - 16);
        }

        // High-tier icy street glaze & polished workshop wood lacquer sheen
        const sheenCol = showPolish && !p.broken ? REFLECTIVE_SET[p.type] : null;
        if (sheenCol && ph >= 8) {
          if (p.type === 'snow' || p.type === 'snow_ledge' || p.type === 'roof_snow' || p.type === 'cobble' || p.type === 'roof_ice' || p.type === 'tower_stone') {
            ctx.fillStyle = 'rgba(14, 34, 76, 0.28)';
            ctx.fillRect(px, ipy + 1, pw, Math.min(11, ph - 1));
          }
          ctx.fillStyle = sheenCol;
          for (let sx = px + 4; sx < px + pw - 8; sx += 24) {
            ctx.fillRect(sx, ipy + 2, 12, 1);
            ctx.fillRect(sx + 6, ipy + 4, 8, 1);
          }
        }
      });
    }

    renderFloorReflections(ctx, level, state, eff, time) {
      // 1. Workshop Hearth Fire, Frosted Window Sky & Workbench Candle Reflections
      if (level.theme === 'workshop') {
        const wsFloor = { type: 'wood', floorY: 305, floorH: 55, platX: 0, platW: 640, gapCanvas: 0 };
        this.drawReflectedLightPool(ctx, 52, wsFloor, '#ffd659', '#d63644', 36, 32, time, 1.1);
        this.drawReflectedLightPool(ctx, 320, wsFloor, '#7dd3fc', '#1e3a8a', 52, 22, time, 2.3);
        [291, 441].forEach((cx, i) => {
          this.drawReflectedLightPool(ctx, cx, wsFloor, '#ffd659', '#f59e0b', 14, 18, time, 5 + i);
        });
      }

      // 2. Lit Street / Tower Lanterns & Glow Pools
      const lFrame = Math.floor(time * 6) % 4;
      level.lanterns.forEach((l) => {
        if (!l.lit) return;
        const floorInfo = this.getReflectionFloor(level, l.x, l.y, time);
        if (!floorInfo) return;
        const lx = Math.round(l.x * 0.5);
        const ly = Math.round(l.y * 0.5);
        const lSpr = this.atlas.props['lantern_lit' + lFrame];
        this.drawReflectedLightPool(ctx, lx, floorInfo, '#ffd659', '#f59e0b', 22, 32, time, l.x * 0.03);
        this.drawInvertedSpriteReflection(ctx, lSpr, lx, ly, floorInfo, time, l.x * 0.05, 0.44);
      });

      // 3. Illuminated Puzzle Terminal & Exit Door
      if (level.puzzleTerminal) {
        const term = level.puzzleTerminal;
        const floorInfo = this.getReflectionFloor(level, term.x, term.y, time);
        if (floorInfo) {
          const tx = Math.round(term.x * 0.5);
          const ty = Math.round(term.y * 0.5);
          const key = term.isFinalHeart
            ? state.puzzleSolved ? 'terminal_heart_solved' : 'terminal_heart_idle'
            : state.puzzleSolved ? 'terminal_solved' : 'terminal_idle';
          const spr = this.atlas.props[key];
          if (state.puzzleSolved) {
            this.drawReflectedLightPool(ctx, tx, floorInfo, '#ffd659', '#f59e0b', 22, 22, time, 7.1);
          }
          this.drawInvertedSpriteReflection(ctx, spr, tx, ty, floorInfo, time, 7.1, state.puzzleSolved ? 0.3 : 0.2);
        }
      }
      if (level.exitDoor && state.puzzleSolved) {
        const door = level.exitDoor;
        const floorInfo = this.getReflectionFloor(level, door.x, door.y, time);
        if (floorInfo) {
          this.drawReflectedLightPool(ctx, Math.round(door.x * 0.5), floorInfo, '#fff5bf', '#f59e0b', 24, 24, time, 8.2);
        }
      }

      // 4. Collectible Clockwork Gears & Keys Near Floors
      level.collectibles.forEach((c) => {
        if (c.collected) return;
        const floorInfo = this.getReflectionFloor(level, c.x, c.y + 18, time);
        if (!floorInfo) return;
        const cx = Math.round(c.x * 0.5);
        const cy = Math.round(c.y * 0.5 + Math.sin(time * 3.5 + c.x * 0.05) * 2);
        const fIdx = Math.floor(time * 5 + c.x * 0.03) % 4;
        const spr = this.sprites.get((c.kind === 'gear' ? 'gear' : 'key') + fIdx, 1);
        this.drawReflectedLightPool(ctx, cx, floorInfo, '#ffd659', '#f59e0b', 12, 12, time, c.x * 0.07);
        this.drawInvertedSpriteReflection(ctx, spr, cx, cy + Math.floor(spr.height / 2), floorInfo, time, c.x * 0.07, 0.25);
      });

      // 4b. Uncollected Winter Letters & Holiday Postcards Near Floors
      (level.letters || []).forEach((lt) => {
        if (lt.collected) return;
        const floorInfo = this.getReflectionFloor(level, lt.x, lt.y, time);
        if (!floorInfo) return;
        const lx = Math.round(lt.x * 0.5);
        const ly = Math.round(lt.y * 0.5);
        const bob = Math.round(Math.sin(time * 2.4 + lt.x * 0.04) * 1);
        const spr = this.sprites.get((lt.kind === 'postcard' ? 'postcard_card' : 'letter_env') + '0', 1);
        if (!spr) return;
        this.drawInvertedSpriteReflection(ctx, spr, lx, ly - 2 + bob, floorInfo, time, lt.x * 0.05, 0.24);
      });

      // 5. NPCs (Master Alistair, Mrs. Clara, Kevin)
      level.npcs.forEach((npc) => {
        if (npc.hidden) return;
        const act = npc.activity || (npc.kind === 'alistair' ? 'bed_rest' : 'idle');
        if (npc.id === 'alistair' && act !== 'bed_rest' && npc.homeX !== undefined && npc.homeY !== undefined) {
          const bedFloor = this.getReflectionFloor(level, npc.homeX, npc.homeY, time);
          if (bedFloor) {
            const bx = Math.round(npc.homeX * 0.5);
            const by = Math.round(npc.homeY * 0.5);
            const bedCycle = [0, 0, 1, 2, 1, 0, 3, 0];
            const emptySpr = this.sprites.get('alistair_bed_empty' + bedCycle[Math.floor(time * 2.2) % bedCycle.length], 1);
            this.drawReflectedLightPool(ctx, bx + 20, bedFloor, '#ffd659', '#f59e0b', 14, 14, time, 3.1);
            this.drawInvertedSpriteReflection(ctx, emptySpr, bx + 6, by, bedFloor, time, 3.1, 0.26);
          }
        }
        const floorInfo = this.getReflectionFloor(level, npc.x, npc.y, time);
        if (!floorInfo) return;
        const nx = Math.round(npc.x * 0.5);
        const ny = Math.round((npc.y - (npc.hopY || 0)) * 0.5);
        const info = this.getNpcSpriteInfo(npc, time);
        if (!info) return;
        const spr = this.sprites.get(info.frame, info.facing);
        if (npc.kind === 'alistair' && act === 'bed_rest') {
          this.drawReflectedLightPool(ctx, nx + 20, floorInfo, '#ffd659', '#f59e0b', 14, 14, time, 3.1);
        }
        const alpha = act === 'bed_rest' ? 0.26 : 0.32;
        this.drawInvertedSpriteReflection(ctx, spr, nx + (info.offsetX || 0), ny, floorInfo, time, 3.8, alpha);
      });

      // 6. Companions (Felix & Kevin)
      const fInfo = this.getFelixSpriteInfo(state.felix, state.felixSenseTimer > 0, time);
      const felixFloor = this.getReflectionFloor(level, state.felix.x + 14, state.felix.y + 32, time);
      if (felixFloor) {
        const fSpr = this.sprites.get(fInfo.frame, fInfo.facing);
        if (state.felixSenseTimer > 0) {
          this.drawReflectedLightPool(ctx, fInfo.fx + 8, felixFloor, '#ffd659', '#f59e0b', 14, 12, time, 2.2);
        }
        this.drawInvertedSpriteReflection(ctx, fSpr, fInfo.fx + 8, fInfo.feetY, felixFloor, time, 2.2, 0.44);
      }

      if (state.hasKevin) {
        const kInfo = this.getKevinSpriteInfo(state.kevin, time);
        const kevinFloor = this.getReflectionFloor(level, state.kevin.x + state.kevin.w * 0.5, state.kevin.y + state.kevin.h, time);
        if (kevinFloor) {
          const kSpr = this.sprites.get(kInfo.frame, kInfo.facing);
          this.drawInvertedSpriteReflection(ctx, kSpr, kInfo.centerX, kInfo.feetY, kevinFloor, time, 3.8, 0.44);
        }
      }

      // 7. Player (Mila) Real-Time Live Sprite Reflection & Directional Cone Floor Pool
      const mInfo = this.getMilaSpriteInfo(state.player, time);
      const milaFloor = this.getReflectionFloor(level, state.player.x + state.player.w * 0.5, state.player.y + state.player.h, time);
      if (milaFloor) {
        const mSpr = this.sprites.get(mInfo.frame, mInfo.facing);
        const sweep = Math.max(-1, Math.min(1, typeof state.lanternDir === 'number' ? state.lanternDir : (state.player.facing || 1)));
        this.drawReflectedLightPool(
          ctx,
          mInfo.centerX + Math.round(sweep * 26),
          milaFloor,
          '#ffd659',
          '#f59e0b',
          28 + Math.round(Math.abs(sweep) * 20),
          20,
          time,
          1.4
        );
        if (state.warmth > 50) {
          this.drawReflectedLightPool(ctx, mInfo.centerX, milaFloor, '#ffd659', '#f59e0b', 16, 18, time, 0.9);
        }
        this.drawInvertedSpriteReflection(ctx, mSpr, mInfo.centerX, mInfo.feetY, milaFloor, time, 0.9, 0.52);
      }
    }

    collectReadableLightPockets(level, state, camX) {
      const pockets = this._lightPockets;
      pockets.length = 0;
      const add = (sx, sy, r, power = 1.0) => {
        if (sx < -r - 40 || sx > this.W + r + 40) return;
        pockets.push({ x: sx, y: sy, r, invR: 1 / Math.max(1, r), power });
      };

      if (level.theme === 'workshop') {
        add(52 - camX, 268, 108, 1.0);
        add(300 - camX, 268, 72, 0.85);
      }

      if (level.lanterns) {
        for (let i = 0; i < level.lanterns.length; i++) {
          const l = level.lanterns[i];
          if (!l.lit) continue;
          add(l.x * 0.5 - camX, l.y * 0.5 - 40, 96, 1.05);
        }
      }

      if (state.felix) {
        const fx = state.felix.x * 0.5 - camX + 8;
        const fy = state.felix.y * 0.5 + 4;
        add(fx, fy, state.felixSenseTimer > 0 ? 78 : 42, state.felixSenseTimer > 0 ? 1.05 : 0.72);
      }

      if (state.hasKevin && state.kevin) {
        add(state.kevin.x * 0.5 - camX + 6, state.kevin.y * 0.5 + 11, 28, 0.65);
      }

      if (level.hiddenClues) {
        const felixOn = state.felixSenseTimer > 0;
        for (let i = 0; i < level.hiddenClues.length; i++) {
          const cl = level.hiddenClues[i];
          add(cl.x * 0.5 - camX, cl.y * 0.5 - 9, (cl.discovered || felixOn) ? 44 : 26, (cl.discovered || felixOn) ? 0.9 : 0.52);
        }
      }

      if (level.collectibles) {
        for (let i = 0; i < level.collectibles.length; i++) {
          const c = level.collectibles[i];
          if (!c.collected) add(c.x * 0.5 - camX, c.y * 0.5, 28, 0.65);
        }
      }

      if (level.letters) {
        for (let i = 0; i < level.letters.length; i++) {
          const lt = level.letters[i];
          if (!lt.collected) add(lt.x * 0.5 - camX, lt.y * 0.5 - 8, 28, 0.68);
        }
      }

      if (level.puzzleTerminal) {
        const tm = level.puzzleTerminal;
        add(tm.x * 0.5 - camX, tm.y * 0.5 - 16, state.puzzleSolved ? 82 : 44, state.puzzleSolved ? 1.0 : 0.75);
      }

      if (level.exitDoor && state.puzzleSolved) {
        add(level.exitDoor.x * 0.5 - camX, level.exitDoor.y * 0.5 - 24, 72, 0.95);
      }

      const rm = level.clockworkRoom;
      if (rm) {
        if (rm.hintX) add(rm.hintX * 0.5 - camX, (rm.hintY || rm.y) * 0.5 - 16, 48, 0.76);
        if (rm.heatVentX) add(rm.heatVentX * 0.5 - camX, rm.y * 0.5 - 10, 56, 0.88);
        if (rm.runeX) add(rm.runeX * 0.5 - camX, rm.runeY * 0.5 - 26, 62, 0.92);
      }

      return pockets;
    }

    renderDirectionalLanternShadow(ctx, level, state, eff, time, camX) {
      const p = state.player;
      if (!p) return;
      const dbg = (eff && eff.debug) || {};
      if (dbg.lanternEnabled === false) return;

      const rangeMult = Math.max(0.4, Math.min(2.2, dbg.lanternRangeMult !== undefined ? Number(dbg.lanternRangeMult) : 1));
      const darkMult = Math.max(0, Math.min(1.6, dbg.lanternDarkMult !== undefined ? Number(dbg.lanternDarkMult) : 1));
      const sweep = Math.max(-1, Math.min(1, typeof state.lanternDir === 'number' ? state.lanternDir : (p.facing || 1)));
      const dirAbs = Math.abs(sweep);
      const lanX = Math.round((p.x + p.w * 0.5) * 0.5) - camX + sweep * 5;
      const lanY = Math.round((p.y + p.h) * 0.5) - (p.crouching ? 10 : 14);
      const solvedDimScale = (level.id === 'clocktower' && state.puzzleSolved) ? 0.65 : 1;
      const baseMaxDark = Math.min(0.88, (level.theme === 'workshop' ? 0.34 : level.theme === 'clocktower' ? 0.45 : 0.56) * solvedDimScale * darkMult);

      if (eff.quality === 'low') {
        if (baseMaxDark > 0.01) {
          const dirSign = sweep >= 0 ? 1 : -1;
          const gx0 = lanX - dirSign * (155 * dirAbs + 38);
          const gx1 = lanX + dirSign * (112 * dirAbs * rangeMult + 48);
          const grad = ctx.createLinearGradient(camX + gx0, 0, camX + gx1, 0);
          grad.addColorStop(0, `rgba(4, 8, 24, ${(baseMaxDark * 0.82).toFixed(2)})`);
          grad.addColorStop(Math.min(0.64, 0.44 + 0.14 * dirAbs), `rgba(4, 8, 24, ${(0.2 * dirAbs * darkMult).toFixed(2)})`);
          grad.addColorStop(1, 'rgba(4, 8, 24, 0)');
          ctx.fillStyle = grad;
          ctx.fillRect(camX, 0, this.W, this.H);
        }

        // Simple directional amber offset fan on Low preset
        const coneLen = Math.round((48 + 132 * dirAbs) * rangeMult);
        ctx.fillStyle = 'rgba(255, 204, 88, 0.08)';
        const outerX = sweep >= 0 ? Math.round(camX + lanX - 8) : Math.round(camX + lanX - coneLen + 8);
        ctx.fillRect(outerX, Math.round(lanY - 40), coneLen, 80);
        ctx.fillStyle = 'rgba(255, 224, 128, 0.07)';
        const innerLen = Math.round(coneLen * 0.56);
        const innerX = sweep >= 0 ? Math.round(camX + lanX - 2) : Math.round(camX + lanX - innerLen + 2);
        ctx.fillRect(innerX, Math.round(lanY - 22), innerLen, 44);
        return;
      }

      const isHigh = eff.quality === 'high';
      const flicker = 1 + Math.sin(time * 7.6) * 0.045 + Math.cos(time * 14.3) * 0.025;
      const edgeFlicker = 0.9 + 0.1 * Math.sin(time * 11.2 + 0.8);
      const warmthFactor = 0.88 + 0.12 * Math.max(0, Math.min(1, (state.warmth || 100) / 100));
      const effConeLen = (54 + (isHigh ? 186 : 164) * dirAbs) * flicker * warmthFactor * rangeMult;
      const camQ = Math.round(camX * 0.25) & 3;
      const pockets = this.collectReadableLightPockets(level, state, camX);
      const maxDark = isHigh ? Math.min(0.88, baseMaxDark + 0.04 * darkMult) : baseMaxDark;

      const darkData = this.darkImg.data;
      const coneData = this.coneImg.data;
      const bayer = this.bayer4;
      const w = this.lightW;
      const h = this.lightH;
      const darkLevels = isHigh ? [0, 36, 74, 114, 152] : [0, 32, 66, 102, 138];
      const coneAlphas = isHigh ? [0, 22, 40, 60] : [0, 16, 30, 44];

      let idx = 0;
      for (let gy = 0; gy < h; gy++) {
        const sy = gy * 4 + 2;
        const dy = sy - lanY;
        const bRow = (gy & 3) << 2;
        for (let gx = 0; gx < w; gx++) {
          const sx = gx * 4 + 2;
          const dx = sx - lanX;

          // Symmetric close halo around Mila so turn sweeps never darken her spot
          const auraNorm = Math.hypot(dx / 38, dy / 32);
          const aura = auraNorm < 1 ? (1 - auraNorm) : 0;

          // Smooth directional forward cone extending along lanternDir
          let coneLight = 0;
          let warmCore = 0;
          const fwd = dx * sweep;
          if (fwd >= -14 && fwd <= effConeLen) {
            const t = (fwd + 14) / (effConeLen + 14);
            const spreadY = (20 + t * (94 * dirAbs + 14)) * flicker;
            const ey = Math.abs(dy) / spreadY;
            if (ey < 1.0) {
              const lenFalloff = Math.min(1, (1 - t) * 1.45);
              const radFalloff = Math.min(1, (1 - ey) * 1.38);
              coneLight = lenFalloff * radFalloff;
              warmCore = coneLight * (0.48 + 0.52 * (1 - t * 0.7)) * edgeFlicker;
            }
          }

          // Trailing darkness strictly behind Mila along -sweep
          const trailDist = -dx * sweep;
          const trailDark = trailDist > 6 ? Math.min(1, (trailDist - 6) / 118) : 0;
          const periphDark = 0.34 * (1 - coneLight * 0.92);
          let darkness = maxDark * Math.max(periphDark, trailDark * dirAbs + 0.25 * (1 - dirAbs));

          // Cutout Mila aura & forward cone
          darkness = Math.max(0, darkness - aura * 0.92 - coneLight * 1.15);

          // Cutout lit streetlamps, workshop hearth, Felix clues & nearby interactive collectibles
          if (darkness > 0.01) {
            for (let pIdx = 0; pIdx < pockets.length; pIdx++) {
              const pk = pockets[pIdx];
              const pdx = sx - pk.x;
              if (pdx > pk.r || pdx < -pk.r) continue;
              const pdy = sy - pk.y;
              if (pdy > pk.r || pdy < -pk.r) continue;
              const dist = Math.hypot(pdx, pdy) * pk.invR;
              if (dist < 1) {
                darkness = Math.max(0, darkness - (1 - dist) * pk.power * 0.85);
                if (darkness <= 0.01) break;
              }
            }
          }

          // Ordered 16-bit Bayer quantization
          const b = bayer[bRow | ((gx + camQ) & 3)];
          const dVal = Math.max(0, Math.min(1, darkness / Math.max(0.01, maxDark) + (b - 0.46) * 0.14));
          const step = dVal < 0.16 ? 0 : dVal < 0.38 ? 1 : dVal < 0.62 ? 2 : dVal < 0.82 ? 3 : 4;
          darkData[idx + 3] = darkLevels[step];

          // Warm Amber/Brass Forward Cone Fill
          const wVal = warmCore + (aura * 0.42);
          if (wVal > 0.08) {
            const wDither = wVal + (b - 0.46) * 0.18;
            const wStep = wDither < 0.14 ? 0 : wDither < 0.42 ? 1 : wDither < 0.72 ? 2 : 3;
            const wAlpha = coneAlphas[wStep];
            if (wAlpha > 0) {
              coneData[idx] = 255;
              coneData[idx + 1] = wStep >= 2 ? 216 : 168;
              coneData[idx + 2] = wStep >= 2 ? 96 : 44;
              coneData[idx + 3] = wAlpha;
            } else {
              coneData[idx + 3] = 0;
            }
          } else {
            coneData[idx + 3] = 0;
          }
          idx += 4;
        }
      }

      this.darkCtx.putImageData(this.darkImg, 0, 0);
      this.enforceCrisp(ctx);
      ctx.drawImage(this.darkCanvas, 0, 0, w, h, camX, 0, this.W, this.H);

      this.coneCtx.putImageData(this.coneImg, 0, 0);
      ctx.save();
      this.enforceCrisp(ctx);
      ctx.globalCompositeOperation = 'lighter';
      ctx.drawImage(this.coneCanvas, 0, 0, w, h, camX, 0, this.W, this.H);
      ctx.restore();
    }

    renderConeSurfaceReflections(ctx, level, state, eff, time, camX) {
      if (eff.quality === 'low' || !state.player) return;
      const dbg = (eff && eff.debug) || {};
      if (dbg.lanternEnabled === false) return;
      const rangeMult = Math.max(0.4, Math.min(2.2, dbg.lanternRangeMult !== undefined ? Number(dbg.lanternRangeMult) : 1));
      const p = state.player;
      const sweep = Math.max(-1, Math.min(1, typeof state.lanternDir === 'number' ? state.lanternDir : (p.facing || 1)));
      const dirAbs = Math.abs(sweep);
      const isHigh = eff.quality === 'high';
      const flicker = 0.86 + 0.14 * Math.sin(time * 8.2 + 0.4);
      const worldLanX = (p.x + p.w * 0.5) * 0.5 + sweep * 5;
      const worldLanY = (p.y + p.h) * 0.5 - (p.crouching ? 10 : 14);
      const coneLen = (54 + (isHigh ? 186 : 164) * dirAbs) * flicker * rangeMult;

      const FROST_SET = { ice: 1, roof_ice: 1, fragile_ice: 1, snow: 1, cobble: 1, roof_snow: 1 };
      const BRASS_SET = { wood: 1, stone: 1, tower_stone: 1, awning: 1, shelf: 1 };

      ctx.save();
      for (let i = 0; i < level.platforms.length; i++) {
        const plat = level.platforms[i];
        if (plat.broken) continue;
        const isFrost = Boolean(FROST_SET[plat.type]);
        const isBrass = Boolean(BRASS_SET[plat.type]);
        if (!isFrost && !isBrass) continue;

        const px1 = Math.round(plat.x * 0.5);
        const px2 = Math.round((plat.x + plat.w) * 0.5);
        if (px2 < camX || px1 > camX + this.W) continue;
        const py = Math.round(plat.y * 0.5);
        const dy = Math.abs(py - worldLanY);
        if (dy > 118) continue;

        const visStart = Math.max(px1, camX);
        const visEnd = Math.min(px2, camX + this.W);
        for (let gx = visStart; gx < visEnd - 4; gx += 12) {
          const midX = gx + 5;
          const fwd = (midX - worldLanX) * sweep;
          if (fwd < -12 || fwd > coneLen) continue;
          const t = (fwd + 12) / (coneLen + 12);
          const spreadY = 22 + t * (92 * dirAbs + 14);
          if (dy > spreadY) continue;

          const falloff = (1 - t * 0.8) * (1 - dy / (spreadY + 1)) * flicker;
          if (falloff <= 0.14) continue;

          const segW = Math.min(visEnd - gx, isHigh ? 8 : 6);
          ctx.globalAlpha = Math.min(isHigh ? 0.72 : 0.48, falloff * (isHigh ? 0.78 : 0.52));
          ctx.fillStyle = isFrost ? (falloff > 0.48 ? '#fff5bf' : '#bae6fd') : (falloff > 0.48 ? '#fff5bf' : '#ffd659');
          ctx.fillRect(gx, py, segW, 1);
          if (isHigh && falloff > 0.36 && (plat.type === 'ice' || plat.type === 'roof_ice' || plat.type === 'wood' || plat.type === 'cobble')) {
            ctx.globalAlpha = Math.min(0.45, falloff * 0.42);
            ctx.fillStyle = isFrost ? '#7dd3fc' : '#f59e0b';
            ctx.fillRect(gx + 1, py + 2, Math.max(2, segW - 2), 1);
          }
        }
      }

      // Crisp specular edge glints on brass terminal & unlocked gate hardware inside cone
      if (level.puzzleTerminal) {
        const tx = Math.round(level.puzzleTerminal.x * 0.5);
        const ty = Math.round(level.puzzleTerminal.y * 0.5) - 18;
        const fwd = (tx - worldLanX) * sweep;
        if (fwd >= -16 && fwd <= coneLen && Math.abs(ty - worldLanY) < 95) {
          ctx.globalAlpha = (isHigh ? 0.75 : 0.52) * flicker;
          ctx.fillStyle = '#fff5bf';
          ctx.fillRect(tx - 5, ty - 6, 4, 1);
          ctx.fillRect(tx + 3, ty + 2, 3, 1);
        }
      }
      ctx.restore();
    }

    renderReadabilityHighlights(ctx, level, state, eff, time) {
      // Preserve crisp readability for lit streetlamp flames, lit clue plaques, and terminal beacons without double-drawing props
      if (level.lanterns) {
        for (let i = 0; i < level.lanterns.length; i++) {
          const l = level.lanterns[i];
          if (!l.lit) continue;
          const lx = Math.round(l.x * 0.5);
          const ly = Math.round(l.y * 0.5);
          const bright = Math.floor(time * 6 + l.x * 0.05) % 2 === 0;
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(lx - 2, ly - 46, 4, 5);
          ctx.fillStyle = bright ? '#fff5bf' : '#ffd659';
          ctx.fillRect(lx - 1, ly - 45, 2, 3);
        }
      }

      const felixGlow = state.felixSenseTimer > 0;
      if (level.hiddenClues) {
        for (let i = 0; i < level.hiddenClues.length; i++) {
          const cl = level.hiddenClues[i];
          if (!cl.discovered && !felixGlow) continue;
          const cx = Math.round(cl.x * 0.5);
          const cy = Math.round(cl.y * 0.5) - 18;
          if (eff.bloom) {
            this.drawGlow(ctx, 'gold_sm', cx, cy + 9);
          }
          const spr = this.sprites.get('clue_plaque_lit', 1);
          if (spr) ctx.drawImage(spr, cx - 9, cy);
          if (felixGlow && !cl.discovered) {
            const bob = Math.round(Math.sin(time * 6) * 2);
            ctx.fillStyle = '#fff5bf';
            ctx.fillRect(cx - 1, cy - 6 + bob, 2, 4);
            ctx.fillRect(cx - 2, cy - 5 + bob, 4, 2);
          }
        }
      }

      if (level.puzzleTerminal && !state.puzzleSolved) {
        const tx = Math.round(level.puzzleTerminal.x * 0.5);
        const ty = Math.round(level.puzzleTerminal.y * 0.5);
        const bob = Math.round(Math.sin(time * 4) * 2);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(tx - 4, ty - 43 + bob, 8, 8);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(tx - 3, ty - 42 + bob, 6, 2);
        ctx.fillRect(tx - 2, ty - 40 + bob, 4, 2);
        ctx.fillRect(tx - 1, ty - 38 + bob, 2, 2);
      }
    }

    tileFillRect(ctx, tile, x, y, w, h) {
      const tw = tile.width;
      const th = tile.height;
      for (let ty = 0; ty < h; ty += th) {
        const dh = Math.min(th, h - ty);
        for (let tx = 0; tx < w; tx += tw) {
          const dw = Math.min(tw, w - tx);
          ctx.drawImage(tile, 0, 0, dw, dh, x + tx, y + ty, dw, dh);
        }
      }
    }

    // =========================================================================
    // PIXEL PROPS, LANTERNS, TERMINALS, DOORS & COLLECTIBLES
    // =========================================================================
    drawBrassGate(ctx, worldX, topY, bottomY, isOpen, time, accentCol) {
      const gx = Math.round(worldX * 0.5);
      const gy1 = Math.round(topY * 0.5);
      const gy2 = Math.round(bottomY * 0.5);
      const h = Math.max(8, gy2 - gy1);

      // Walnut & Cast-Brass Archway Header
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(gx - 6, gy1 - 3, 12, 6);
      ctx.fillStyle = '#7a4726';
      ctx.fillRect(gx - 5, gy1 - 2, 10, 4);
      ctx.fillStyle = isOpen ? '#10b981' : (accentCol || '#f59e0b');
      ctx.fillRect(gx - 2, gy1 - 1, 4, 2);

      if (isOpen) {
        // Retracted upper bar teeth peeking gently
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(gx - 4, gy1 + 3, 8, 4);
        ctx.fillStyle = '#d99b26';
        ctx.fillRect(gx - 3, gy1 + 3, 2, 3);
        ctx.fillRect(gx + 1, gy1 + 3, 2, 3);
        return;
      }

      // Locked Heavy Brass Escapement Bars!
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(gx - 5, gy1 + 3, 10, h - 3);
      ctx.fillStyle = '#7a4726';
      ctx.fillRect(gx - 4, gy1 + 3, 3, h - 3);
      ctx.fillRect(gx + 1, gy1 + 3, 3, h - 3);
      ctx.fillStyle = '#d99b26';
      ctx.fillRect(gx - 3, gy1 + 4, 1, h - 5);
      ctx.fillRect(gx + 2, gy1 + 4, 1, h - 5);

      // Horizontal lock cross-belts & glowing padlock core
      for (let by = gy1 + 10; by < gy2 - 6; by += 14) {
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(gx - 5, by, 10, 4);
        ctx.fillStyle = '#b5630a';
        ctx.fillRect(gx - 4, by + 1, 8, 2);
      }
      const cy = gy1 + Math.floor(h * 0.5);
      const blink = Math.floor(time * 4) % 2 === 0;
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(gx - 3, cy - 3, 6, 6);
      ctx.fillStyle = blink ? '#fff5bf' : (accentCol || '#ffd659');
      ctx.fillRect(gx - 2, cy - 2, 4, 4);
    }

    drawDialGear(ctx, cx, cy, rad, teeth, step, totalSteps, rimCol, needleCol, locked, solved) {
      const rot = (step / totalSteps) * Math.PI * 2 - Math.PI * 0.5;
      // 12 o'clock Golden XII Target Crown above wheel
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(cx - 3, cy - rad - 6, 6, 5);
      ctx.fillStyle = step === 0 ? '#10b981' : '#ffd659';
      ctx.fillRect(cx - 2, cy - rad - 5, 4, 3);

      // Stepped pixel gear circle
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(cx - rad - 1, cy - rad - 1, rad * 2 + 2, rad * 2 + 2);
      for (let t = 0; t < teeth; t++) {
        const a = rot + (t / teeth) * Math.PI * 2;
        const tx = Math.round(cx + Math.cos(a) * (rad + 2));
        const ty = Math.round(cy + Math.sin(a) * (rad + 2));
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(tx - 2, ty - 2, 4, 4);
        ctx.fillStyle = rimCol;
        ctx.fillRect(tx - 1, ty - 1, 2, 2);
      }
      ctx.fillStyle = '#1b284d';
      ctx.fillRect(cx - rad + 2, cy - rad + 2, (rad - 2) * 2, (rad - 2) * 2);
      ctx.fillStyle = solved ? '#10b981' : rimCol;
      ctx.fillRect(cx - rad + 3, cy - rad + 3, (rad - 3) * 2, 2);
      ctx.fillRect(cx - rad + 3, cy + rad - 5, (rad - 3) * 2, 2);

      // Clockwork indicator hand pixel stepping
      const steps = Math.max(4, rad - 2);
      for (let d = 1; d <= steps; d++) {
        const nx = Math.round(cx + Math.cos(rot) * d);
        const ny = Math.round(cy + Math.sin(rot) * d);
        ctx.fillStyle = needleCol;
        ctx.fillRect(nx - 1, ny - 1, 2, 2);
      }
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(cx - 2, cy - 2, 4, 4);
      ctx.fillStyle = '#fff5bf';
      ctx.fillRect(cx - 1, cy - 1, 2, 2);

      if (locked) {
        // Teal Brass Pawl Clamp engaging rim
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(cx - rad - 5, cy - 3, 6, 6);
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(cx - rad - 4, cy - 2, 4, 4);
      }
    }

    renderClockworkRoom(ctx, level, state, settings, time) {
      const rm = level && level.clockworkRoom;
      const rs = level && level.roomState;
      if (!rm || !rs) return;

      // Helper for chamber engraved plaque post
      const drawPlaque = (wx, wy) => {
        const px = Math.round(wx * 0.5);
        const py = Math.round(wy * 0.5);
        const spr = this.sprites.get('clue_plaque_lit', 1);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(px - 2, py - 12, 4, 12);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(px - 1, py - 11, 2, 11);
        if (spr) ctx.drawImage(spr, px - 9, py - 27);
      };

      if (rm.kind === 'mirrorGear') {
        const gx = Math.round(rm.gearsCenterX * 0.5);
        const gy = Math.round(rm.gearsY * 0.5);
        // Ornate wall mounting frame behind mirrored wheels
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(gx - 56, gy - 28, 112, 54);
        ctx.fillStyle = '#1b284d';
        ctx.fillRect(gx - 54, gy - 26, 108, 50);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(gx - 55, gy - 27, 110, 2);
        ctx.fillRect(gx - 55, gy + 24, 110, 2);

        if (settings.bloom) {
          this.drawGlow(ctx, 'gold_sm', gx - 24, gy);
          this.drawGlow(ctx, 'gold_sm', gx + 24, gy);
        }

        this.drawDialGear(ctx, gx - 24, gy, 15, 8, rs.left, rm.steps, '#ffd659', '#ffffff', rs.clutchLocked, rs.solved);
        this.drawDialGear(ctx, gx + 24, gy, 15, 8, rs.right, rm.steps, '#7dd3fc', '#fff5bf', false, rs.solved);

        // Plaque, Reset Crank, Drive Lever, Clutch Lever
        drawPlaque(rm.clueX, rm.y);
        const rx = Math.round(rm.resetX * 0.5);
        const ry = Math.round(rm.y * 0.5);
        const rSpr = this.sprites.get('reset_crank0', 1);
        if (rSpr) ctx.drawImage(rSpr, rx - Math.floor(rSpr.width / 2), ry - rSpr.height);

        const dx = Math.round(rm.driveLeverX * 0.5);
        const dSpr = this.sprites.get((rs.left % 2 === 0) ? 'lever_left' : 'lever_right', 1);
        if (dSpr) ctx.drawImage(dSpr, dx - Math.floor(dSpr.width / 2), ry - dSpr.height);

        const cx = Math.round(rm.clutchLeverX * 0.5);
        const cSpr = this.sprites.get(rs.clutchLocked ? 'clutch_locked' : 'clutch_open', 1);
        if (cSpr) ctx.drawImage(cSpr, cx - Math.floor(cSpr.width / 2), ry - cSpr.height);

        this.drawBrassGate(ctx, rm.gateX, rm.gateTopY, rm.gateBottomY, rs.solved, time, '#ffd659');
      } else if (rm.kind === 'keyWing') {
        drawPlaque(rm.clueX, rm.y);
        const vy = Math.round(rm.y * 0.5);

        // Warm Bazaar Steam Brazier / Grate for melting the Frosted Key!
        const hx = Math.round(rm.heatVentX * 0.5);
        if (settings.bloom) {
          this.drawGlow(ctx, 'amber_md', hx, vy - 10);
        }
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(hx - 14, vy - 6, 28, 6);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(hx - 13, vy - 5, 26, 4);
        const ember = Math.floor(time * 7) % 2 === 0;
        ctx.fillStyle = ember ? '#ffd659' : '#f59e0b';
        ctx.fillRect(hx - 9, vy - 5, 18, 2);
        // Gentle rising warm steam wisps
        for (let i = 0; i < 3; i++) {
          const sy = Math.floor((time * 16 + i * 7) % 22);
          ctx.fillStyle = i % 2 === 0 ? 'rgba(255, 214, 89, 0.7)' : 'rgba(186, 230, 253, 0.75)';
          ctx.fillRect(hx - 6 + i * 6, vy - 8 - sy, 2, 3);
        }

        // Uncollected Keys floating softly over walnut brackets
        (rm.keys || []).forEach((k) => {
          if (rs.keys && rs.keys[k.id]) return;
          const kx = Math.round(k.x * 0.5);
          const ky = Math.round(k.y * 0.5);
          const bob = Math.round(Math.sin(time * 3 + k.x * 0.04) * 1.5);
          if (settings.tier && settings.tier.shadows) {
            this.drawPixelShadow(ctx, kx, ky, 6, 4 + bob);
          }
          if (k.id === 'masterwork' && settings.bloom) {
            this.drawGlow(ctx, 'gold_sm', kx, ky - 11 + bob);
          }
          const spr = this.sprites.get('wing_key_' + k.id, 1);
          if (spr) ctx.drawImage(spr, kx - 8, ky - 19 + bob);
        });

        // Two Wing Lock Cylinders: Aux Crescent & Main Crown Gate
        const ax = Math.round(rm.auxLockX * 0.5);
        const auxSpr = this.sprites.get(rs.auxUnlocked ? 'wing_lock_aux_open' : 'wing_lock_aux_closed', 1);
        if (auxSpr) ctx.drawImage(auxSpr, ax - 9, vy - 22);

        const mx = Math.round(rm.mainLockX * 0.5);
        const mainSpr = this.sprites.get(rs.gateUnlocked ? 'wing_lock_main_open' : 'wing_lock_main_closed', 1);
        if (mainSpr) ctx.drawImage(mainSpr, mx - 9, vy - 22);

        this.drawBrassGate(ctx, rm.gateX, rm.gateTopY, rm.gateBottomY, rs.solved, time, '#5eead4');
      } else if (rm.kind === 'gateMaze') {
        drawPlaque(rm.clueX, rm.y);

        // Background Brass Conduit Wires showing Gate Logic visually
        const gx1 = Math.round(rm.plateP1.x * 0.5);
        const gyD = Math.round(rm.plateP1.y * 0.5);
        ctx.fillStyle = rs.g1Open ? '#f59e0b' : '#5eead4';
        ctx.fillRect(gx1 - 22, gyD - 28, 62, 1);
        const gxLow = Math.round(rm.turnstileLow.x * 0.5);
        ctx.fillStyle = '#d99b26';
        ctx.fillRect(gxLow, gyD - 36, 1, 14);
        ctx.fillRect(gxLow, gyD - 36, 26, 1);
        const gxHigh = Math.round(rm.turnstileHigh.x * 0.5);
        const gyU = Math.round(rm.turnstileHigh.y * 0.5);
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(gxHigh, gyU - 26, 76, 1);

        // Reset Crank (Lower Start Corridor)
        const rx = Math.round(rm.resetX * 0.5);
        const ry = Math.round(rm.resetY * 0.5);
        const rSpr = this.sprites.get(rs.resetPulledTimer > 0 ? 'reset_crank1' : 'reset_crank0', 1);
        if (rSpr) ctx.drawImage(rSpr, rx - Math.floor(rSpr.width / 2), ry - rSpr.height);

        // Pressure Plate P1
        const px = Math.round(rm.plateP1.x * 0.5);
        const py = Math.round(rm.plateP1.y * 0.5);
        const pSpr = this.sprites.get(rs.g1Open ? 'plate_up' : 'plate_down', 1);
        if (pSpr) ctx.drawImage(pSpr, px - Math.floor(pSpr.width / 2), py - pSpr.height);

        // Lower & Upper Turnstiles
        const lx = Math.round(rm.turnstileLow.x * 0.5);
        const ly = Math.round(rm.turnstileLow.y * 0.5);
        const lSpr = this.sprites.get(rs.g_deadOpen ? 'turnstile_amber1' : 'turnstile_amber0', 1);
        if (lSpr) ctx.drawImage(lSpr, lx - Math.floor(lSpr.width / 2), ly - lSpr.height);

        const hx = Math.round(rm.turnstileHigh.x * 0.5);
        const hy = Math.round(rm.turnstileHigh.y * 0.5);
        const hSpr = this.sprites.get(rs.solved ? 'turnstile_teal1' : 'turnstile_teal0', 1);
        if (hSpr) ctx.drawImage(hSpr, hx - Math.floor(hSpr.width / 2), hy - hSpr.height);

        // All 6 Synchronized Brass Gates
        const g = rm.gates;
        this.drawBrassGate(ctx, g.g1.x, g.g1.topY, g.g1.bottomY, rs.g1Open, time, '#f59e0b');
        this.drawBrassGate(ctx, g.g2.x, g.g2.topY, g.g2.bottomY, rs.g2Open, time, '#5eead4');
        this.drawBrassGate(ctx, g.g_up.x, g.g_up.topY, g.g_up.bottomY, rs.g_upOpen, time, '#5eead4');
        this.drawBrassGate(ctx, g.g_dead.x, g.g_dead.topY, g.g_dead.bottomY, rs.g_deadOpen, time, '#f59e0b');
        this.drawBrassGate(ctx, g.g3.x, g.g3.topY, g.g3.bottomY, rs.g3Open, time, '#ffd659');
        this.drawBrassGate(ctx, g.g_floor.x, g.g_floor.topY, g.g_floor.bottomY, rs.solved, time, '#ffd659');
      } else if (rm.kind === 'shadowLock') {
        drawPlaque(rm.clueX, rm.y);

        const wallX = Math.round(rm.runeX * 0.5);
        const floorY = Math.round(rm.runeY * 0.5);
        const wallTopY = floorY - 68;

        // Carved Stone Frieze Wall Backdrop behind Shadow Lock
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(wallX - 66, wallTopY - 8, 132, 68);
        ctx.fillStyle = '#152248';
        ctx.fillRect(wallX - 64, wallTopY - 6, 128, 64);
        ctx.fillStyle = '#7a4726';
        ctx.fillRect(wallX - 65, wallTopY - 7, 130, 2);

        // Step A offset (6 beats, center === 3) & Step B offset (4 beats, center === 3)
        const offsetsA = [-24, -16, -8, 0, 10, 18];
        const offsetsB = [22, 11, -12, 0];
        const dxA = offsetsA[(rs.stepA || 0) % offsetsA.length];
        const dxB = offsetsB[(rs.stepB || 0) % offsetsB.length];

        // Hanging Clockwork Lantern (Left Upper Bracket)
        const lanX = Math.round(rm.lanternX * 0.5) + Math.round(dxA * 0.35);
        const lanY = Math.round(rm.lanternY * 0.5);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(lanX - 1, lanY - 16, 2, 14);
        ctx.fillRect(lanX - 5, lanY - 4, 10, 11);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(lanX - 3, lanY - 2, 6, 7);
        if (settings.bloom) {
          this.drawGlow(ctx, 'gold_sm', lanX, lanY + 1);
        }

        // Giant Cog-Pendulum (Right Upper Pivot)
        const pendPivotX = Math.round(rm.pendulumX * 0.5);
        const pendY = Math.round(rm.pendulumY * 0.5);
        const pendBobX = pendPivotX + Math.round(dxB * 0.45);
        ctx.fillStyle = '#d99b26';
        for (let k = 0; k <= 10; k++) {
          const lx = Math.round(pendPivotX + ((pendBobX - pendPivotX) * k) / 10);
          const ly = pendY - 12 + Math.round(k * 1.4);
          ctx.fillRect(lx - 1, ly, 2, 2);
        }
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(pendBobX - 5, pendY, 10, 10);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(pendBobX - 4, pendY + 1, 8, 8);
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(pendBobX - 2, pendY + 3, 4, 4);

        // Cast Crisp Pixel Shadows onto Frieze Wall + Target Alignment Notches!
        const lit = Boolean(rs.aligned || rs.solved);
        // Permanent brass center notch markers (top ▼ & bottom ▲) showing exact alignment point
        ctx.fillStyle = lit ? '#5eead4' : '#ffd659';
        ctx.fillRect(wallX - 4, wallTopY + 9, 8, 2);
        ctx.fillRect(wallX - 2, wallTopY + 11, 4, 2);
        ctx.fillRect(wallX - 2, floorY - 16, 4, 2);
        ctx.fillRect(wallX - 4, floorY - 14, 8, 2);

        if (!rs.solved) {
          // Shadow Beam A (Indigo cast pillar -> target = wallX + dxA)
          const shAx = wallX + dxA;
          const aCentered = dxA === 0;
          ctx.fillStyle = lit ? 'rgba(9, 13, 30, 0.85)' : 'rgba(9, 13, 30, 0.65)';
          ctx.fillRect(shAx - 6, wallTopY + 16, 12, 36);
          ctx.fillStyle = aCentered ? '#5eead4' : '#38bdf8';
          ctx.fillRect(shAx - 2, wallTopY + 12, 4, 4);

          // Shadow Beam B (Deep Cog Shadow -> target = wallX + dxB)
          const shBx = wallX + dxB;
          const bCentered = dxB === 0;
          ctx.fillStyle = lit ? 'rgba(9, 13, 30, 0.85)' : 'rgba(9, 13, 30, 0.65)';
          ctx.fillRect(shBx - 5, wallTopY + 16, 10, 36);
          ctx.fillStyle = bCentered ? '#ffd659' : '#f59e0b';
          ctx.fillRect(shBx - 2, wallTopY + 52, 4, 4);
        }

        // Illuminated Sun-Moon Wall Keyhole Rune at exact center!
        if (lit && settings.bloom) {
          this.drawGlow(ctx, 'gold_sm', wallX, floorY - 30);
        }
        const runeSpr = this.sprites.get(lit ? 'shadow_rune_lit' : 'shadow_rune_dim', 1);
        if (runeSpr) {
          ctx.drawImage(runeSpr, wallX - 14, floorY - 46);
        }
        if (lit && !rs.solved && Math.floor(time * 8) % 2 === 0) {
          ctx.fillStyle = '#5eead4';
          ctx.fillRect(wallX - 15, floorY - 47, 30, 1);
          ctx.fillRect(wallX - 15, floorY - 15, 30, 1);
        }

        // Subtle wrong-beat flash ring
        if (rs.flashTimer > 0) {
          ctx.fillStyle = '#d63644';
          ctx.fillRect(wallX - 15, floorY - 47, 30, 2);
          ctx.fillRect(wallX - 15, floorY - 15, 30, 2);
        }

        // 12-beat Phase Indicator Bar right under Rune (Beat 3 marked with bright gold target crown!)
        const beatMod = (rs.tickCount || 0) % 12;
        ctx.fillStyle = lit ? '#5eead4' : '#ffd659';
        ctx.fillRect(wallX - 24 + 3 * 4, floorY - 12, 3, 1);
        for (let b = 0; b < 12; b++) {
          const px = wallX - 24 + b * 4;
          const isMatchPip = b === 3;
          ctx.fillStyle = (rs.solved || (b === beatMod && lit))
            ? '#5eead4'
            : (b === beatMod ? '#ffd659' : (isMatchPip ? '#941c2c' : '#263561'));
          ctx.fillRect(px, floorY - 10, 3, 3);
        }

        // Summit Escapement Shield blocking Great Heart until Shadow Lock solved!
        this.drawBrassGate(ctx, rm.gateX, rm.gateTopY, rm.gateBottomY, rs.solved, time, '#5eead4');
      }
    }

    renderCovers(ctx, level, player, time, settings) {
      level.covers.forEach((c) => {
        const cx = Math.round(c.x * 0.5);
        const cy = Math.round(c.y * 0.5);
        const cw = Math.round(c.w * 0.5);
        const ch = Math.round(c.h * 0.5);

        const propKey = c.kind === 'chimney' ? 'chimney' : c.kind === 'barrel' ? 'barrel' : 'crate';
        const spr = this.atlas.props[propKey];
        const drawX = cx + Math.floor((cw - spr.width) / 2);
        const drawY = cy - spr.height;
        if (settings && settings.tier && settings.tier.shadows) {
          this.drawPixelShadow(ctx, cx + Math.floor(cw * 0.5), cy, Math.floor(spr.width * 0.45), 0);
        }
        ctx.drawImage(spr, drawX, drawY);

        // Rising gentle chimney smoke from rooftop chimneys
        if (c.kind === 'chimney') {
          this.drawChimneySmoke(ctx, drawX + 10, drawY, time + c.x * 0.01, -1.2);
          this.drawChimneySmoke(ctx, drawX + 22, drawY, time + c.x * 0.01 + 0.5, -1.2);
        }

        const near =
          Math.abs(player.x + player.w * 0.5 - (c.x + c.w * 0.5)) < c.w * 0.85 &&
          Math.abs(player.y + player.h - c.y) < 38;
        if (near && player.crouching) {
          const badge = this.sprites.get('safe_badge', 1);
          ctx.drawImage(badge, cx + Math.floor((cw - badge.width) / 2), drawY - 13);
        }
      });
    }

    renderBoostSpots(ctx, level, state, time) {
      if (!state.hasKevin) return;
      level.boostSpots.forEach((b) => {
        const bx = Math.round(b.x * 0.5);
        const by = Math.round(b.y * 0.5);
        const bob = Math.round(Math.sin(time * 4.5) * 2);

        // Glowing pixel chevron arrow above Kevin boost spot
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 6, by - 25 + bob, 12, 10);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(bx - 1, by - 24 + bob, 2, 8);
        ctx.fillRect(bx - 3, by - 22 + bob, 6, 2);
        ctx.fillRect(bx - 5, by - 20 + bob, 2, 2);
        ctx.fillRect(bx + 3, by - 20 + bob, 2, 2);

        // Glowing teal floor rune marker
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(bx - 11, by - 2, 22, 2);
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(bx - 5, by - 2, 10, 1);
      });
    }

    renderLantern(ctx, l, settings, time) {
      const lx = Math.round(l.x * 0.5);
      const ly = Math.round(l.y * 0.5);

      if (settings.tier && settings.tier.shadows) {
        this.drawPixelShadow(ctx, lx, ly, 7, 0);
      }

      if (l.lit) {
        if (settings.bloom) {
          if (settings.tier && settings.tier.halos) {
            this.drawFlickerAmberHalo(ctx, lx, ly - 44, time, l.x * 0.05, 'amber_lg', 'gold_md');
          } else {
            const glowKey = Math.floor(time * 4 + l.x) % 2 === 0 ? 'amber_md' : 'gold_md';
            this.drawGlow(ctx, glowKey, lx, ly - 44);
          }
        }
        const frame = Math.floor(time * 6 + l.x * 0.05) % 4;
        const spr = this.atlas.props['lantern_lit' + frame];
        ctx.drawImage(spr, lx - Math.floor(spr.width / 2), ly - spr.height);
      } else {
        const spr = this.atlas.props.lantern_unlit;
        ctx.drawImage(spr, lx - Math.floor(spr.width / 2), ly - spr.height);
      }
    }

    renderPuzzleTerminal(ctx, term, solved, settings, time) {
      const tx = Math.round(term.x * 0.5);
      const ty = Math.round(term.y * 0.5);

      if (settings.tier && settings.tier.shadows) {
        this.drawPixelShadow(ctx, tx, ty, 12, 0);
      }

      if (solved && settings.bloom) {
        if (settings.tier && settings.tier.halos) {
          this.drawFlickerAmberHalo(ctx, tx, ty - 18, time, 2.5, 'amber_md', term.isFinalHeart ? 'gold_xl' : 'gold_md');
        } else {
          this.drawGlow(ctx, term.isFinalHeart ? 'gold_md' : 'amber_sm', tx, ty - 18);
        }
      } else if (!solved && settings.bloom && settings.tier && settings.tier.halos) {
        this.drawFlickerAmberHalo(ctx, tx, ty - 17, time, 1.9, 'amber_sm', 'gold_sm');
      }

      const key = term.isFinalHeart
        ? solved
          ? 'terminal_heart_solved'
          : 'terminal_heart_idle'
        : solved
        ? 'terminal_solved'
        : 'terminal_idle';
      const spr = this.atlas.props[key];
      ctx.drawImage(spr, tx - Math.floor(spr.width / 2), ty - spr.height);

      // Mounted pixel gear spinning on console face
      this.drawPixelGear(ctx, tx, ty - 17, 'xs', solved ? time * 1.4 : 0);
    }

    renderExitDoor(ctx, door, unlocked, settings, time) {
      const dx = Math.round(door.x * 0.5);
      const dy = Math.round(door.y * 0.5);

      if (unlocked && settings.bloom) {
        this.drawGlow(ctx, 'gold_md', dx, dy - 26);
      }

      const key = unlocked ? (Math.floor(time * 3) % 2 === 0 ? 'door_open0' : 'door_open1') : 'door_locked';
      const spr = this.atlas.props[key];
      ctx.drawImage(spr, dx - Math.floor(spr.width / 2), dy - spr.height);
    }

    renderCollectible(ctx, c, level, felixGlow, settings, time) {
      const cx = Math.round(c.x * 0.5);
      const cy = Math.round(c.y * 0.5 + Math.sin(time * 3.5 + c.x * 0.05) * 2);

      if (settings.tier && settings.tier.shadows) {
        const floorInfo = this.getReflectionFloor(level, c.x, c.y + 18, time);
        if (floorInfo) {
          this.drawPixelShadow(ctx, cx, floorInfo.floorY, 5, floorInfo.floorY - cy - 5);
        }
      }

      if (felixGlow) {
        this.drawGlow(ctx, 'gold_md', cx, cy);
        // Starlight reveal pixel diamond reticle
        const r = 9 + (Math.floor(time * 6) % 2);
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(cx, cy - r, 1, 2);
        ctx.fillRect(cx, cy + r - 1, 1, 2);
        ctx.fillRect(cx - r, cy, 2, 1);
        ctx.fillRect(cx + r - 1, cy, 2, 1);
      } else if (!c.hidden && settings.bloom) {
        if (settings.tier && settings.tier.halos) {
          this.drawFlickerAmberHalo(ctx, cx, cy, time, c.x * 0.04, 'amber_md', 'gold_sm');
        } else {
          this.drawGlow(ctx, 'gold_sm', cx, cy);
        }
      }

      const fIdx = Math.floor(time * 5 + c.x * 0.03) % 4;
      const sprite = this.sprites.get((c.kind === 'gear' ? 'gear' : 'key') + fIdx, 1);
      ctx.drawImage(sprite, cx - Math.floor(sprite.width / 2), cy - Math.floor(sprite.height / 2));
    }

    renderLetters(ctx, level, time, settings) {
      if (!level.letters || !level.letters.length) return;
      level.letters.forEach((lt) => {
        if (lt.collected) return;
        const lx = Math.round(lt.x * 0.5);
        const ly = Math.round(lt.y * 0.5);
        const bob = Math.round(Math.sin(time * 2.4 + lt.x * 0.04) * 1);
        const cycle = (time + lt.x * 0.013) % 2.6;
        const glint = cycle < 0.55;

        if (settings.tier && settings.tier.shadows) {
          this.drawPixelShadow(ctx, lx, ly, 6, 2 + bob);
        }

        if (glint && settings.bloom) {
          this.drawGlow(ctx, 'gold_sm', lx, ly - 8 + bob);
        }

        const key = (lt.kind === 'postcard' ? 'postcard_card' : 'letter_env') + (glint ? '1' : '0');
        const spr = this.sprites.get(key, 1);
        if (spr) {
          ctx.drawImage(spr, lx - Math.floor(spr.width / 2), ly - spr.height - 2 + bob);
        }

        // Subtle periodic starlight sparkle so observant players spot hidden notes
        if (glint) {
          const sx = lx + (cycle < 0.28 ? -6 : 6);
          const sy = ly - 13 + bob;
          const bright = Math.floor(time * 10) % 2 === 0;
          ctx.fillStyle = bright ? '#ffffff' : '#fff5bf';
          ctx.fillRect(sx, sy - 1, 1, 3);
          ctx.fillRect(sx - 1, sy, 3, 1);
          ctx.fillStyle = lt.kind === 'postcard' ? '#bae6fd' : '#ffd659';
          ctx.fillRect(sx, sy, 1, 1);
        }
      });
    }

    renderPolarEasterEgg(ctx, level, time, settings) {
      const egg = level.polarEasterEgg;
      if (!egg) return;
      const ex = Math.round(egg.x * 0.5);
      const ey = Math.round(egg.y * 0.5);

      const spr = this.sprites.get(egg.collected ? 'polar_drift_empty' : 'polar_drift_egg', 1);
      if (spr) {
        ctx.drawImage(spr, ex - Math.floor(spr.width / 2), ey - spr.height + 2);
      }

      if (egg.collected) return;

      // Subtle periodic starlight glint every 2.8 seconds on the silver sleigh bell & gold ticket!
      const cycle = time % 2.8;
      if (cycle < 0.7) {
        if (settings.bloom && cycle < 0.45) {
          this.drawGlow(ctx, 'gold_sm', ex - 4, ey - 10);
        }
        const gx = cycle < 0.35 ? ex - 6 : ex + 6;
        const gy = cycle < 0.35 ? ey - 12 : ey - 8;
        const twinkle = Math.floor(time * 12) % 2 === 0;
        ctx.fillStyle = twinkle ? '#ffffff' : '#fff5bf';
        ctx.fillRect(gx, gy - 2, 1, 5);
        ctx.fillRect(gx - 2, gy, 5, 1);
        ctx.fillStyle = '#bae6fd';
        ctx.fillRect(gx, gy, 1, 1);
      }
    }

    renderHiddenClues(ctx, level, felixGlow, settings, time) {
      if (!level.hiddenClues || !level.hiddenClues.length) return;
      level.hiddenClues.forEach((cl) => {
        if (cl.discovered || felixGlow) return; // Lit plaques render once in post-shadow readability pass
        const cx = Math.round(cl.x * 0.5);
        const cy = Math.round(cl.y * 0.5) - 18;
        const spr = this.sprites.get('clue_plaque_hidden', 1);
        ctx.drawImage(spr, cx - 9, cy);
      });
    }

    renderFallingIce(ctx, level, time) {
      if (!level.fallingIce || !level.fallingIce.length) return;
      const spr = this.atlas.props.falling_ice;
      level.fallingIce.forEach((ice) => {
        if (ice.state === 'shatter') return;
        const ix = Math.round(ice.x * 0.5);
        const iy = Math.round((ice.y !== undefined ? ice.y : ice.topY) * 0.5);
        const shake = ice.state === 'warn' ? (Math.floor(time * 40) % 2 === 0 ? -1 : 1) : 0;

        // Subtle ceiling frost bracket where ice forms
        ctx.fillStyle = '#7dd3fc';
        ctx.fillRect(ix - 9, Math.round(ice.topY * 0.5) - 2, 18, 2);

        // Telegraph frost warning drops before falling!
        if (ice.state === 'warn') {
          const dropY = iy + 14 + Math.floor((time * 70) % 18);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(ix - 1, dropY, 2, 3);
          ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
          ctx.fillRect(ix - 4, Math.round(ice.groundY * 0.5) - 2, 8, 2);
        }

        ctx.drawImage(spr, ix - Math.floor(spr.width / 2) + shake, iy - 4);
      });
    }

    renderSteamVents(ctx, level, time) {
      if (!level.steamVents || !level.steamVents.length) return;
      const spr = this.atlas.props.steam_vent;
      level.steamVents.forEach((sv) => {
        const vx = Math.round(sv.x * 0.5);
        const vy = Math.round(sv.y * 0.5);
        ctx.drawImage(spr, vx - Math.floor(spr.width / 2), vy - spr.height);

        if (sv.state === 'warn') {
          // Small hissing warning puffs!
          for (let i = 0; i < 3; i++) {
            const p = (time * 3.5 + i * 0.33) % 1;
            const py = Math.round(vy - 12 - p * 16);
            const px = vx - 2 + Math.round(Math.sin(time * 12 + i) * 2);
            ctx.fillStyle = 'rgba(255, 245, 191, 0.7)';
            ctx.fillRect(px, py, 4, 3);
          }
        } else if (sv.state === 'active') {
          // Tall pressurized 16-bit column of golden-white steam!
          const jetH = 54;
          for (let y = 0; y < jetH; y += 4) {
            const frac = y / jetH;
            const sway = Math.round(Math.sin(time * 24 + y * 0.25) * (1 + frac * 2));
            const w = Math.round(6 + frac * 8);
            ctx.fillStyle = y < 18 ? 'rgba(255, 245, 191, 0.88)' : 'rgba(226, 240, 255, 0.72)';
            ctx.fillRect(vx - Math.floor(w / 2) + sway, vy - 12 - y, w, 4);
          }
        }
      });
    }

    // =========================================================================
    // CHARACTERS, COMPANIONS & SPECTERS (Smooth Pixel Animations!)
    // =========================================================================
    renderShadowOfTime(ctx, s, time) {
      const sx = Math.round(s.x * 0.5);
      const sy = Math.round(s.y * 0.5 + Math.sin(time * 2.6 + s.minX) * 2);
      const dir = s.vx >= 0 ? 1 : -1;
      const gLen = Math.round(s.gazeRange * 0.5);

      // Stepped 16-bit Bayer-Dithered Frost Gaze Cone
      ctx.save();
      for (let step = 6; step < gLen; step += 3) {
        const frac = step / gLen;
        const halfH = Math.floor(5 + frac * 15);
        ctx.fillStyle = frac < 0.5 ? 'rgba(56, 189, 248, 0.22)' : 'rgba(56, 189, 248, 0.12)';
        ctx.fillRect(sx + dir * step, sy - halfH, dir * 2, halfH * 2);
      }
      ctx.restore();

      const frame = 'shadow_float' + (Math.floor(time * 4.5) % 4);
      const spr = this.sprites.get(frame, dir);
      ctx.drawImage(spr, sx - Math.floor(spr.width / 2), sy - Math.floor(spr.height / 2));
    }

    getNpcSpriteInfo(npc, time) {
      const facing = npc.facing !== undefined ? npc.facing : (npc.kind === 'kevin' ? -1 : 1);
      const act = npc.activity || (npc.kind === 'alistair' ? 'bed_rest' : 'idle');

      if (npc.kind === 'alistair') {
        if (act === 'bed_rest') {
          const cycle = [0, 0, 1, 2, 1, 0, 3, 0];
          const fIdx = cycle[Math.floor(time * 2.2) % cycle.length];
          return { frame: 'alistair_bed' + fIdx, facing: 1, offsetX: 6 };
        }
        if (act === 'walking') {
          const fIdx = Math.floor(time * 6.5) % 4;
          return { frame: 'alistair_walk' + fIdx, facing, offsetX: 0 };
        }
        const fIdx = Math.floor(time * 2.1) % 2;
        return { frame: 'alistair_stand' + fIdx, facing, offsetX: 0 };
      }

      if (npc.kind === 'clara') {
        if (act === 'walking') {
          const fIdx = Math.floor(time * 7.2) % 4;
          return { frame: 'clara_walk' + fIdx, facing, offsetX: 0 };
        }
        if (act === 'celebrating' || act === 'looking_up') {
          const fIdx = Math.floor(time * 3.8) % 2;
          return { frame: 'clara_happy' + fIdx, facing, offsetX: 0 };
        }
        const cycle = [0, 1, 2, 0, 1, 3];
        const fIdx = cycle[Math.floor(time * 2.4) % cycle.length];
        return { frame: 'clara_idle' + fIdx, facing, offsetX: 0 };
      }

      if (npc.kind === 'kevin') {
        if (act === 'walking') {
          const fIdx = Math.floor(time * 8.5) % 4;
          return { frame: 'kevin_run' + fIdx, facing, offsetX: 0 };
        }
        if (act === 'celebrating' || act === 'looking_up') {
          const fIdx = Math.floor(time * 4.2) % 2;
          return { frame: 'kevin_happy' + fIdx, facing, offsetX: 0 };
        }
        const cycle = [0, 1, 2, 0, 1, 3];
        const fIdx = cycle[Math.floor(time * 2.4) % cycle.length];
        return { frame: 'kevin_idle' + fIdx, facing, offsetX: 0 };
      }

      return null;
    }

    renderNPC(ctx, npc, settings, time) {
      const act = npc.activity || (npc.kind === 'alistair' ? 'bed_rest' : 'idle');

      // Leave Alistair's carved oak bed & glowing bedside candle intact after he rises
      if (npc.id === 'alistair' && act !== 'bed_rest' && npc.homeX !== undefined && npc.homeY !== undefined) {
        const bx = Math.round(npc.homeX * 0.5);
        const by = Math.round(npc.homeY * 0.5);
        if (settings.tier && settings.tier.shadows) {
          this.drawPixelShadow(ctx, bx + 2, by, 20, 0);
        }
        if (settings.bloom) {
          if (settings.tier && settings.tier.halos) {
            this.drawFlickerAmberHalo(ctx, bx + 22, by - 18, time, 4.1, 'amber_md', 'gold_sm');
          } else {
            this.drawGlow(ctx, 'amber_sm', bx + 22, by - 18);
          }
        }
        const bedCycle = [0, 0, 1, 2, 1, 0, 3, 0];
        const emptyBed = this.sprites.get('alistair_bed_empty' + bedCycle[Math.floor(time * 2.2) % bedCycle.length], 1);
        ctx.drawImage(emptyBed, bx - 24, by - emptyBed.height);
      }

      if (npc.hidden) return;

      const nx = Math.round(npc.x * 0.5);
      const ny = Math.round(npc.y * 0.5);
      const hopPx = Math.round((npc.hopY || 0) * 0.5);
      const info = this.getNpcSpriteInfo(npc, time);
      if (!info) return;
      const spr = this.sprites.get(info.frame, info.facing);

      if (npc.kind === 'alistair' && act === 'bed_rest') {
        if (settings.tier && settings.tier.shadows) {
          this.drawPixelShadow(ctx, nx + 2, ny, 20, 0);
        }
        if (settings.bloom) {
          if (settings.tier && settings.tier.halos) {
            this.drawFlickerAmberHalo(ctx, nx + 22, ny - 18, time, 4.1, 'amber_md', 'gold_sm');
          } else {
            this.drawGlow(ctx, 'amber_sm', nx + 22, ny - 18);
          }
        }
        ctx.drawImage(spr, nx - 24, ny - spr.height);
        return;
      }

      if (settings.tier && settings.tier.shadows) {
        this.drawPixelShadow(ctx, nx, ny, 7, hopPx);
      }

      if (act === 'warming' && settings.bloom) {
        this.drawGlow(ctx, 'amber_sm', nx, ny - 14 - hopPx);
      }

      const drawY = ny - hopPx - spr.height;
      ctx.drawImage(spr, nx - Math.floor(spr.width / 2), drawY);

      if (npc.kind === 'clara' && (act === 'idle' || act === 'warming')) {
        // Curling pixel steam wisps from her gingerbread cookie tray
        const sy = Math.floor((time * 12) % 9);
        const dir = info.facing >= 0 ? 1 : -1;
        ctx.fillStyle = 'rgba(255, 246, 220, 0.85)';
        ctx.fillRect(nx + dir * 6, drawY + spr.height - 13 - sy, 1, 2);
        ctx.fillRect(nx + dir * 9, drawY + spr.height - 15 - ((sy + 4) % 9), 1, 2);
      }

      if (act === 'inspecting' && Math.sin(time * 5.2) > 0.72) {
        const sparkX = nx + info.facing * 9;
        const sparkY = drawY + 9;
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(sparkX, sparkY, 2, 1);
        ctx.fillRect(sparkX, sparkY - 1, 1, 3);
      }

      if ((act === 'celebrating' || act === 'looking_up') && Math.sin(time * 5.6 + nx) > 0.25) {
        const bob = Math.floor(Math.sin(time * 4 + nx) * 2);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(nx - 1, drawY - 5 + bob, 2, 2);
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(nx, drawY - 6 + bob, 1, 1);
      }
    }

    getFelixSpriteInfo(felix, glowing, time) {
      const fx = Math.round(felix.x * 0.5);
      const fy = Math.round(felix.y * 0.5);
      const speedX = Math.abs(felix.vx || 0);
      const velY = felix.vy || 0;
      let pose = 'idle0';
      if (Math.abs(velY) > 55) {
        pose = velY < 0 ? 'jump_up' : 'jump_fall';
      } else if (speedX > 22) {
        pose = 'run' + (Math.floor(time * 11) % 4);
      } else {
        const idleCycle = [0, 1, 2, 1, 0, 3];
        pose = 'idle' + idleCycle[Math.floor(time * 2.8) % idleCycle.length];
      }
      return {
        frame: (glowing ? 'felix_glow_' : 'felix_') + pose,
        facing: felix.facing || 1,
        fx,
        fy,
        feetY: fy + 11
      };
    }

    renderFelix(ctx, felix, level, glowing, settings, time, hintBubble = null) {
      const info = this.getFelixSpriteInfo(felix, glowing, time);
      const fx = info.fx;
      const fy = info.fy;

      if (settings.tier && settings.tier.shadows) {
        const floorInfo = this.getReflectionFloor(level, felix.x + 14, felix.y + 32, time);
        if (floorInfo) {
          this.drawPixelShadow(ctx, fx + 8, floorInfo.floorY, 6, floorInfo.floorY - info.feetY);
        }
      }

      // Expanding crisp golden pixel starlight wave when Starlight Sense (F) is active!
      if (glowing) {
        if (settings.bloom) {
          this.drawGlow(ctx, 'gold_sm', fx + 8, fy + 4);
        }
        const pulse = (Math.floor(time * 52) % 68) + 10;
        this.drawPixelRing(ctx, fx + 8, fy + 4, pulse, pulse - 1, '#ffd659');
      }

      const spr = this.sprites.get(info.frame, info.facing);
      // Anchor Felix cleanly near ground height (original felix.y + 11 = ground line)
      ctx.drawImage(spr, fx - 2, fy - 5);

      // Cozy 16-bit Pixel Speech Bubble when Felix points out an unsolved puzzle!
      if (hintBubble) {
        const bob = Math.round(Math.sin(time * 7) * 1.5);
        const label = hintBubble.dir > 0 ? 'MEOW! >' : hintBubble.dir < 0 ? '< MEOW!' : 'MEOW! *';
        const bw = 46;
        const bh = 13;
        const bx = Math.max(4, Math.min(this.W - bw - 4, Math.round(fx + 8 - bw * 0.5)));
        const by = Math.max(4, fy - 22 + bob);

        // Stepped crisp pixel speech bubble
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(bx - 1, by, bw + 2, bh);
        ctx.fillRect(bx, by - 1, bw, bh + 2);
        // Pointer tail
        const tailX = Math.max(bx + 4, Math.min(bx + bw - 8, fx + 6));
        ctx.fillRect(tailX, by + bh, 5, 2);
        ctx.fillRect(tailX + 1, by + bh + 2, 3, 2);

        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(bx, by, bw, bh);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(bx, by + bh - 1, bw, 1);
        ctx.fillStyle = '#fff6dc';
        ctx.fillRect(tailX + 1, by + bh, 3, 2);

        ctx.fillStyle = '#941c2c';
        ctx.font = 'bold 7px monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(label, bx + Math.round(bw * 0.5), by + 6);
        ctx.textAlign = 'left';
        ctx.textBaseline = 'alphabetic';
      }
    }

    // =========================================================================
    // RETRO 16-BIT PIXEL-ART HUD MINIMAP
    // =========================================================================
    renderMinimap(canvas, state) {
      if (!canvas || !state || !state.level || !state.player) return;
      const lvl = state.level;
      const p = state.player;
      const time = state.time || 0;
      const ctx = canvas.getContext('2d');
      this.enforceCrisp(ctx);

      const W = canvas.width;
      const H = canvas.height;
      ctx.clearRect(0, 0, W, H);

      const padX = 5;
      const padY = 4;
      const innerW = W - padX * 2;
      const innerH = H - padY * 2;
      const fitW = Math.max(lvl.width, 1600);
      const sx = innerW / fitW;
      const sy = innerH / lvl.height;
      const offX = Math.round((W - lvl.width * sx) * 0.5);
      const offY = padY;

      const toMX = (wx) => Math.max(offX, Math.min(offX + Math.round(lvl.width * sx), Math.round(offX + wx * sx)));
      const toMY = (wy) => Math.max(padY, Math.min(H - padY - 1, Math.round(offY + wy * sy)));

      // 1. Subtle theme interior tint + crisp scanlines
      const themeBg = {
        workshop: 'rgba(42, 24, 15, 0.42)',
        streets: 'rgba(13, 23, 54, 0.42)',
        bazaar: 'rgba(40, 22, 20, 0.40)',
        rooftops: 'rgba(11, 24, 52, 0.42)',
        clocktower: 'rgba(22, 20, 42, 0.46)'
      };
      ctx.fillStyle = themeBg[lvl.theme] || 'rgba(12, 20, 46, 0.42)';
      ctx.fillRect(offX, padY, Math.round(lvl.width * sx), innerH);

      ctx.fillStyle = 'rgba(255, 214, 89, 0.05)';
      for (let ry = padY + 3; ry < H - padY; ry += 5) {
        ctx.fillRect(offX, ry, Math.round(lvl.width * sx), 1);
      }

      // 2. Platforms, roofs, shelves, and fragile ice bridges
      lvl.platforms.forEach((plat) => {
        const px = toMX(plat.x);
        const wy = plat.currentY !== undefined ? plat.currentY : plat.y;
        const py = toMY(wy);
        const pw = Math.max(3, Math.round(plat.w * sx));
        const maxBottom = H - padY;
        const ph = plat.solid
          ? Math.max(3, maxBottom - py)
          : Math.max(2, Math.round((plat.h || 18) * sy));

        if (plat.type === 'fragile_ice') {
          ctx.fillStyle = plat.broken ? 'rgba(125, 211, 252, 0.25)' : '#7dd3fc';
          ctx.fillRect(px, py, pw, 2);
          return;
        }

        if (plat.surface === 'ice') {
          ctx.fillStyle = '#0284c7';
          ctx.fillRect(px, py, pw, ph);
          ctx.fillStyle = '#bae6fd';
          ctx.fillRect(px, py, pw, 1);
        } else if (lvl.theme === 'workshop') {
          ctx.fillStyle = '#7a4726';
          ctx.fillRect(px, py, pw, ph);
          ctx.fillStyle = '#ab6f40';
          ctx.fillRect(px, py, pw, 1);
        } else if (plat.type === 'brass_beam' || plat.type === 'gear_plat') {
          ctx.fillStyle = '#925210';
          ctx.fillRect(px, py, pw, ph);
          ctx.fillStyle = '#ffd659';
          ctx.fillRect(px, py, pw, 1);
        } else {
          ctx.fillStyle = '#334673';
          ctx.fillRect(px, py, pw, ph);
          ctx.fillStyle = '#cbd5e1';
          ctx.fillRect(px, py, pw, 1);
        }
      });

      // 3. Exit Door
      if (lvl.exitDoor) {
        const dx = toMX(lvl.exitDoor.x);
        const dy = toMY(lvl.exitDoor.y);
        ctx.fillStyle = '#040712';
        ctx.fillRect(dx - 3, dy - 7, 6, 7);
        ctx.fillStyle = state.puzzleSolved ? '#ffd659' : '#844b2b';
        ctx.fillRect(dx - 2, dy - 6, 4, 6);
        ctx.fillStyle = state.puzzleSolved ? '#fff5bf' : '#d99b26';
        ctx.fillRect(dx - 1, dy - 6, 2, 1);
        ctx.fillRect(dx + 1, dy - 3, 1, 1);
      }

      const pulse = Math.floor(time * 5) % 2 === 0;

      // 4. Uncollected Gears & Keys (Pulsing Amber Icons)
      lvl.collectibles.forEach((c) => {
        if (c.collected) return;
        const cx = toMX(c.x);
        const cy = toMY(c.y);
        ctx.fillStyle = '#040712';
        ctx.fillRect(cx - 1, cy - 1, 4, 4);
        if (c.kind === 'key') {
          ctx.fillStyle = pulse ? '#fff5bf' : '#ffd659';
          ctx.fillRect(cx, cy - 1, 2, 3);
          ctx.fillRect(cx - 1, cy, 4, 1);
        } else {
          ctx.fillStyle = pulse ? '#ffd659' : '#f59e0b';
          ctx.fillRect(cx, cy, 2, 2);
        }
      });

      // 5. Unsolved Puzzle Mechanism (Prominent Pulsing Amber Gear Cross) & Active Clockwork Chamber
      if (lvl.clockworkRoom && lvl.roomState && !lvl.roomState.solved) {
        const rm = lvl.clockworkRoom;
        const rx = toMX(rm.hintX || rm.clueX);
        const ry = toMY((rm.hintY || rm.y) - 22);
        ctx.fillStyle = '#040712';
        ctx.fillRect(rx - 2, ry - 2, 5, 5);
        ctx.fillStyle = pulse ? '#5eead4' : '#38bdf8';
        ctx.fillRect(rx - 1, ry - 1, 3, 3);
        const gateX = rm.gateX !== undefined ? rm.gateX : (rm.gates && rm.gates.g3 ? rm.gates.g3.x : null);
        if (gateX !== null) {
          const gx = toMX(gateX);
          ctx.fillStyle = '#f59e0b';
          ctx.fillRect(gx, ry - 5, 1, 10);
        }
      }
      if (lvl.puzzleTerminal && !state.puzzleSolved) {
        const tx = toMX(lvl.puzzleTerminal.x);
        const ty = toMY(lvl.puzzleTerminal.y - 22);
        ctx.fillStyle = '#040712';
        ctx.fillRect(tx - 3, ty - 3, 7, 7);
        ctx.fillStyle = pulse ? '#fff5bf' : '#f59e0b';
        ctx.fillRect(tx - 2, ty, 5, 1);
        ctx.fillRect(tx, ty - 2, 1, 5);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(tx - 1, ty - 1, 3, 3);
        ctx.fillStyle = '#090d1e';
        ctx.fillRect(tx, ty, 1, 1);
      }

      // 6. Felix Hint Target Highlight Reticle on Minimap
      if (state.felixHintTimer > 0 && state.felixHintTarget) {
        const hx = toMX(state.felixHintTarget.x);
        const hy = toMY((state.felixHintTarget.y || 590) - 22);
        const rad = 4 + (Math.floor(time * 7) % 3);
        ctx.fillStyle = Math.floor(time * 8) % 2 === 0 ? '#fff5bf' : '#ffd659';
        // Crisp targeting corner brackets around puzzle target
        ctx.fillRect(hx - rad, hy - rad, 3, 1);
        ctx.fillRect(hx - rad, hy - rad, 1, 3);
        ctx.fillRect(hx + rad - 2, hy - rad, 3, 1);
        ctx.fillRect(hx + rad, hy - rad, 1, 3);
        ctx.fillRect(hx - rad, hy + rad, 3, 1);
        ctx.fillRect(hx - rad, hy + rad - 2, 1, 3);
        ctx.fillRect(hx + rad - 2, hy + rad, 3, 1);
        ctx.fillRect(hx + rad, hy + rad - 2, 1, 3);
        // Subtle sky beacon dot directly above
        ctx.fillRect(hx, Math.max(padY + 1, hy - rad - 3), 1, 2);
      }

      // 7. Interactive NPCs (Blue Pixel Dots) & Companion Kevin
      lvl.npcs.forEach((n) => {
        if (n.hidden) return;
        const nx = toMX(n.x);
        const ny = toMY(n.y - 24);
        ctx.fillStyle = '#040712';
        ctx.fillRect(nx - 2, ny - 2, 5, 5);
        ctx.fillStyle = n.activity === 'walking' ? '#7dd3fc' : '#38bdf8';
        ctx.fillRect(nx - 1, ny - 1, 3, 3);
        ctx.fillStyle = (n.activity === 'celebrating' || n.activity === 'looking_up') ? '#ffd659' : '#e0f2fe';
        ctx.fillRect(nx - 1, ny - 1, 1, 1);
        if ((n.activity === 'walking' || n.activity === 'celebrating') && Math.sin(time * 6) > 0) {
          ctx.fillStyle = n.activity === 'celebrating' ? '#ffd659' : '#bae6fd';
          ctx.fillRect(nx - 3, ny, 1, 1);
          ctx.fillRect(nx + 3, ny, 1, 1);
        }
      });

      if (state.hasKevin && state.kevin) {
        const kx = toMX(state.kevin.x + 12);
        const ky = toMY(state.kevin.y + 22);
        ctx.fillStyle = '#040712';
        ctx.fillRect(kx - 1, ky - 1, 3, 3);
        ctx.fillStyle = '#5eead4';
        ctx.fillRect(kx, ky, 2, 2);
      }

      // 8. Felix (subtle dark+gold cat dot, bright while running hints!)
      if (state.felix) {
        const fx = toMX(state.felix.x + 8);
        const fy = toMY(state.felix.y + 10);
        ctx.fillStyle = '#040712';
        ctx.fillRect(fx - 1, fy - 1, 3, 3);
        ctx.fillStyle = state.felixHintTimer > 0 ? '#ffd659' : '#f59e0b';
        ctx.fillRect(fx, fy, 2, 2);
      }

      // 9. Mila's Current Position (Blinking Warm White / Gold Dot)
      const mx = toMX(p.x + p.w * 0.5);
      const my = toMY(p.y + p.h * 0.5);
      const milaBlink = Math.floor(time * 4.5) % 2 === 0;
      ctx.fillStyle = '#040712';
      ctx.fillRect(mx - 2, my - 2, 5, 5);
      ctx.fillStyle = milaBlink ? '#ffffff' : '#ffd659';
      ctx.fillRect(mx - 1, my - 1, 3, 3);
      ctx.fillStyle = milaBlink ? '#fff5bf' : '#ffffff';
      ctx.fillRect(mx, my, 1, 1);
    }

    drawMapSpriteRects(ctx, cx, cy, rects) {
      const ox = Math.round(cx);
      const oy = Math.round(cy);
      for (let i = 0; i < rects.length; i++) {
        const r = rects[i];
        ctx.fillStyle = r[4];
        ctx.fillRect(ox + r[0], oy + r[1], r[2], r[3]);
      }
    }

    drawMapEntityLabel(ctx, cx, cy, text, accentColor) {
      ctx.save();
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'top';
      const w = Math.max(20, Math.ceil(ctx.measureText(text).width) + 6);
      const bx = Math.round(cx - w * 0.5);
      const by = Math.round(cy);
      ctx.fillStyle = 'rgba(4, 7, 18, 0.88)';
      ctx.fillRect(bx, by, w, 8);
      ctx.fillStyle = accentColor || '#e0f2fe';
      ctx.fillText(text, Math.round(cx), by + 1);
      ctx.restore();
    }

    drawMapMarker(ctx, kind, cx, cy, time, extra = false) {
      const x = Math.round(cx);
      const y = Math.round(cy);
      const pulse = Math.floor(time * 4.5) % 2 === 0;

      if (kind === 'mila') {
        if (pulse) {
          ctx.fillStyle = 'rgba(255, 245, 191, 0.5)';
          ctx.fillRect(x - 6, y - 6, 12, 1);
          ctx.fillRect(x - 6, y + 5, 12, 1);
          ctx.fillRect(x - 6, y - 5, 1, 10);
          ctx.fillRect(x + 5, y - 5, 1, 10);
        }
        this.drawMapSpriteRects(ctx, x - 4, y - 5, [
          [1, 0, 6, 1, '#040712'],
          [0, 1, 8, 9, '#040712'],
          [1, 1, 6, 2, '#d63644'],
          [2, 2, 4, 1, '#ffd659'],
          [2, 3, 4, 4, '#fde4c8'],
          [2, 4, 1, 1, '#090d1e'],
          [5, 4, 1, 1, '#090d1e'],
          [1, 7, 6, 2, '#1d4ed8']
        ]);
      } else if (kind === 'felix') {
        if (extra) {
          ctx.fillStyle = pulse ? '#fff5bf' : '#ffd659';
          ctx.fillRect(x - 5, y - 5, 10, 1);
          ctx.fillRect(x - 5, y + 4, 10, 1);
        }
        this.drawMapSpriteRects(ctx, x - 3, y - 4, [
          [0, 0, 2, 2, '#2f3b61'],
          [5, 0, 2, 2, '#2f3b61'],
          [0, 2, 7, 5, '#090d1e'],
          [1, 2, 5, 4, '#18203a'],
          [1, 3, 2, 2, '#ffd659'],
          [4, 3, 2, 2, '#ffd659'],
          [1, 6, 5, 2, '#d63644']
        ]);
      } else if (kind === 'alistair') {
        this.drawMapSpriteRects(ctx, x - 4, y - 5, [
          [1, 0, 6, 9, '#040712'],
          [2, 1, 4, 2, '#e2e8f0'],
          [2, 3, 4, 2, '#fde4c8'],
          [1, 5, 6, 2, '#f8fafc'],
          [2, 7, 4, 2, '#38bdf8']
        ]);
      } else if (kind === 'kevin') {
        this.drawMapSpriteRects(ctx, x - 4, y - 5, [
          [1, 0, 6, 9, '#040712'],
          [2, 1, 4, 2, '#14b8a6'],
          [2, 2, 4, 1, '#5eead4'],
          [2, 3, 4, 3, '#fde4c8'],
          [2, 6, 4, 2, '#38bdf8']
        ]);
      } else if (kind === 'clara') {
        this.drawMapSpriteRects(ctx, x - 4, y - 5, [
          [1, 0, 6, 9, '#040712'],
          [2, 1, 4, 2, '#f8fafc'],
          [2, 3, 4, 3, '#fde4c8'],
          [1, 6, 6, 2, '#f43f5e'],
          [2, 6, 4, 2, '#38bdf8']
        ]);
      } else if (kind === 'puzzle_solved') {
        this.drawMapSpriteRects(ctx, x - 4, y - 4, [
          [0, 0, 9, 9, '#040712'],
          [1, 1, 7, 7, '#065f46'],
          [2, 2, 5, 5, '#10b981'],
          [2, 4, 1, 2, '#ecfdf5'],
          [3, 5, 2, 1, '#ecfdf5'],
          [5, 3, 1, 2, '#ecfdf5'],
          [6, 2, 1, 1, '#ecfdf5']
        ]);
      } else if (kind === 'puzzle_unsolved') {
        const rim = pulse ? '#fff5bf' : '#ffd659';
        const core = pulse ? '#fbbf24' : '#d97706';
        this.drawMapSpriteRects(ctx, x - 4, y - 4, [
          [3, 0, 3, 9, '#040712'],
          [0, 3, 9, 3, '#040712'],
          [1, 1, 7, 7, '#040712'],
          [4, 0, 1, 9, rim],
          [0, 4, 9, 1, rim],
          [2, 2, 5, 5, core],
          [3, 3, 3, 3, rim],
          [4, 4, 1, 1, '#090d1e']
        ]);
      }
    }

    renderExpandedWorldMap(canvas, mapInfo) {
      if (!canvas || !mapInfo || !mapInfo.state) return;
      const globalCW = window.CW || {};
      const LEVELS = globalCW.LEVELS;
      const LEVEL_ORDER = globalCW.LEVEL_ORDER;
      const i18n = globalCW.i18n;
      if (!LEVELS || !LEVEL_ORDER) return;

      const t = i18n ? i18n.t : (k) => k;
      const state = mapInfo.state;
      const currentLvl = state.level;
      const currentIdx = Math.max(0, mapInfo.currentLevelIdx || 0);
      const solvedMap = mapInfo.solvedPuzzles || {};
      const time = state.time || 0;

      const ctx = canvas.getContext('2d');
      this.enforceCrisp(ctx);
      const W = canvas.width;
      const H = canvas.height;

      // 1. Warm Aged Parchment Canvas Backdrop & Ink Framing
      ctx.fillStyle = '#ecd8b0';
      ctx.fillRect(0, 0, W, H);
      ctx.fillStyle = '#dfC693';
      ctx.fillRect(0, 0, W, 6);
      ctx.fillRect(0, H - 6, W, 6);
      ctx.fillRect(0, 0, 6, H);
      ctx.fillRect(W - 6, 0, 6, H);

      ctx.strokeStyle = '#7a4726';
      ctx.lineWidth = 2;
      ctx.strokeRect(5, 5, W - 10, H - 10);
      ctx.fillStyle = 'rgba(122, 71, 38, 0.25)';
      ctx.fillRect(8, 8, W - 16, 1);
      ctx.fillRect(8, H - 9, W - 16, 1);

      // Subtle sepia grid lines across parchment
      ctx.fillStyle = 'rgba(122, 71, 38, 0.08)';
      for (let gx = 40; gx < W - 12; gx += 40) ctx.fillRect(gx, 9, 1, H - 18);
      for (let gy = 40; gy < H - 12; gy += 40) ctx.fillRect(9, gy, W - 18, 1);

      // Region Box Layouts across two interconnected tiers
      const regions = {
        workshop:   { x: 16,  y: 138, w: 86,  h: 98, labelKey: 'map.area.workshop',   themeBg: '#1b110c' },
        streets:    { x: 118, y: 138, w: 164, h: 98, labelKey: 'map.area.streets',    themeBg: '#0d1736' },
        bazaar:     { x: 298, y: 138, w: 166, h: 98, labelKey: 'map.area.bazaar',     themeBg: '#1d121c' },
        rooftops:   { x: 16,  y: 14,  w: 222, h: 98, labelKey: 'map.area.rooftops',   themeBg: '#0c1836' },
        clocktower: { x: 262, y: 14,  w: 202, h: 98, labelKey: 'map.area.clocktower', themeBg: '#14132e' }
      };

      // 2. Interconnected Cartographic Route Connectors Between Regions
      const drawHorizArrow = (x1, x2, y) => {
        ctx.fillStyle = '#7a4726';
        for (let dx = x1; dx < x2 - 4; dx += 4) ctx.fillRect(dx, y, 2, 2);
        ctx.fillStyle = '#b45309';
        ctx.fillRect(x2 - 5, y - 2, 2, 6);
        ctx.fillRect(x2 - 3, y - 1, 2, 4);
        ctx.fillRect(x2 - 1, y, 2, 2);
      };

      // Workshop -> Snowy Streets, Snowy Streets -> Old Bazaar, Icy Rooftops -> Clocktower
      drawHorizArrow(103, 117, 206);
      drawHorizArrow(283, 297, 206);
      drawHorizArrow(239, 261, 66);

      // Winding Ascend Path: Bazaar top-right -> Corridor y=126 -> Rooftops bottom-left
      ctx.fillStyle = '#7a4726';
      for (let py = 126; py < 138; py += 4) ctx.fillRect(446, py, 2, 2);
      for (let px = 30; px <= 446; px += 5) ctx.fillRect(px, 125, 3, 2);
      for (let py = 115; py < 126; py += 4) ctx.fillRect(30, py, 2, 2);
      // Up arrow pointing into Rooftops entrance
      ctx.fillStyle = '#b45309';
      ctx.fillRect(28, 117, 6, 2);
      ctx.fillRect(29, 115, 4, 2);
      ctx.fillRect(30, 114, 2, 1);

      ctx.save();
      ctx.font = 'bold 6px "Silkscreen", monospace';
      ctx.fillStyle = '#5c3114';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = '#ecd8b0';
      ctx.fillRect(190, 120, 108, 10);
      ctx.fillStyle = '#6b3818';
      ctx.fillText(t('map.routeAscend'), 244, 125);
      ctx.restore();

      // 3. Render Each Interconnected Game Area Viewport
      LEVEL_ORDER.forEach((lvlId, idx) => {
        const reg = regions[lvlId];
        const isActive = Boolean(currentLvl && currentLvl.id === lvlId);
        const lvl = isActive ? currentLvl : LEVELS[lvlId];
        if (!reg || !lvl) return;

        // Outer Brass / Walnut Area Card
        ctx.fillStyle = '#040712';
        ctx.fillRect(reg.x - 1, reg.y - 1, reg.w + 2, reg.h + 2);
        ctx.fillStyle = isActive ? '#d99b26' : '#7a4726';
        ctx.fillRect(reg.x, reg.y, reg.w, reg.h);
        ctx.fillStyle = isActive ? '#fff3c4' : '#e4cc9a';
        ctx.fillRect(reg.x + 2, reg.y + 2, reg.w - 4, reg.h - 4);

        // Area Title Banner
        ctx.fillStyle = isActive ? '#7c2d12' : '#4c2a15';
        ctx.fillRect(reg.x + 3, reg.y + 3, reg.w - 6, 12);
        ctx.save();
        ctx.font = 'bold 6px "Silkscreen", monospace';
        ctx.textAlign = 'left';
        ctx.textBaseline = 'middle';
        ctx.fillStyle = isActive ? '#ffd659' : '#f5e6c8';
        ctx.fillText(t(reg.labelKey), reg.x + 6, reg.y + 9);
        ctx.restore();

        // Dark Night-Sky Level Blueprint Inset
        const vx = reg.x + 4;
        const vy = reg.y + 16;
        const vw = reg.w - 8;
        const vh = reg.h - 20;
        ctx.fillStyle = reg.themeBg;
        ctx.fillRect(vx, vy, vw, vh);
        ctx.strokeStyle = isActive ? '#f59e0b' : '#263561';
        ctx.lineWidth = 1;
        ctx.strokeRect(vx + 0.5, vy + 0.5, vw - 1, vh - 1);

        // Subtle pixel stars inside outdoor scenes
        if (lvl.theme !== 'workshop') {
          ctx.fillStyle = 'rgba(226, 232, 240, 0.35)';
          for (let s = 0; s < 8; s++) {
            const sx = vx + 6 + ((s * 37 + idx * 19) % (vw - 12));
            const sy = vy + 5 + ((s * 23 + idx * 13) % Math.max(8, Math.floor(vh * 0.48)));
            ctx.fillRect(sx, sy, 1, 1);
          }
        }

        // Clocktower silhouette watermark inside Clocktower map panel
        if (lvlId === 'clocktower') {
          const tx = vx + vw - 34;
          ctx.fillStyle = 'rgba(255, 214, 89, 0.08)';
          ctx.fillRect(tx - 16, vy + 18, 32, vh - 20);
          ctx.fillRect(tx - 10, vy + 10, 20, 8);
          ctx.fillRect(tx - 3, vy + 4, 6, 6);
          ctx.strokeStyle = 'rgba(255, 214, 89, 0.2)';
          ctx.strokeRect(tx - 7, vy + 24, 14, 14);
        }

        const sx = (vw - 8) / lvl.width;
        const sy = (vh - 8) / lvl.height;
        const toX = (wx) => vx + 4 + Math.round(wx * sx);
        const toY = (wy) => vy + 4 + Math.round(wy * sy);

        // Platforms
        lvl.platforms.forEach((plat) => {
          const px = toX(plat.x);
          const wy = plat.currentY !== undefined ? plat.currentY : plat.y;
          const py = toY(wy);
          const pw = Math.max(3, Math.round(plat.w * sx));
          const maxBot = vy + vh - 3;
          const ph = plat.solid
            ? Math.max(4, maxBot - py)
            : Math.max(2, Math.round((plat.h || 18) * sy));

          if (plat.type === 'fragile_ice') {
            ctx.fillStyle = plat.broken ? 'rgba(125, 211, 252, 0.25)' : '#7dd3fc';
            ctx.fillRect(px, py, pw, 2);
          } else if (plat.surface === 'ice') {
            ctx.fillStyle = '#0369a1';
            ctx.fillRect(px, py, pw, ph);
            ctx.fillStyle = '#bae6fd';
            ctx.fillRect(px, py, pw, 2);
          } else if (lvl.theme === 'workshop') {
            ctx.fillStyle = '#7a4726';
            ctx.fillRect(px, py, pw, ph);
            ctx.fillStyle = '#c08250';
            ctx.fillRect(px, py, pw, 2);
          } else if (plat.type === 'brass_beam' || plat.type === 'gear_plat') {
            ctx.fillStyle = '#925210';
            ctx.fillRect(px, py, pw, ph);
            ctx.fillStyle = '#ffd659';
            ctx.fillRect(px, py, pw, 2);
          } else {
            ctx.fillStyle = '#334673';
            ctx.fillRect(px, py, pw, ph);
            ctx.fillStyle = '#dbeafe';
            ctx.fillRect(px, py, pw, 2);
          }
        });

        // Lanterns (warm amber dots if lit, muted slate if unlit)
        (lvl.lanterns || []).forEach((l) => {
          const lx = toX(l.x);
          const ly = toY(l.y - 24);
          ctx.fillStyle = l.lit ? '#ffd659' : '#475569';
          ctx.fillRect(lx - 1, ly - 1, 2, 3);
        });

        // Exit Door
        const isSolved = Boolean(solvedMap[lvlId] || (isActive && state.puzzleSolved) || idx < currentIdx);
        if (lvl.exitDoor) {
          const dx = toX(lvl.exitDoor.x);
          const dy = toY(lvl.exitDoor.y);
          ctx.fillStyle = '#040712';
          ctx.fillRect(dx - 3, dy - 9, 6, 9);
          ctx.fillStyle = isSolved ? '#ffd659' : '#844b2b';
          ctx.fillRect(dx - 2, dy - 8, 4, 8);
        }

        // Puzzle Mechanism Status (Solved Emerald Check vs Unsolved Pulsing Amber Gear)
        const chamberSolvedMap = mapInfo.solvedChambers || {};
        if (lvl.clockworkRoom) {
          const rm = lvl.clockworkRoom;
          const isChSolved = Boolean(
            chamberSolvedMap[rm.id] ||
            isSolved ||
            (isActive && lvl.roomState && lvl.roomState.solved)
          );
          const chX = toX(rm.hintX || rm.clueX);
          const chY = toY((rm.hintY || rm.y) - 44);
          this.drawMapMarker(ctx, isChSolved ? 'puzzle_solved' : 'puzzle_unsolved', chX, chY, time);
        }
        if (lvl.puzzleTerminal) {
          const ptx = toX(lvl.puzzleTerminal.x);
          const pty = toY(lvl.puzzleTerminal.y - 44);
          this.drawMapMarker(ctx, isSolved ? 'puzzle_solved' : 'puzzle_unsolved', ptx, pty, time);
        }

        // NPC Locations (Master Alistair, Kevin, Mrs. Clara)
        const pendingTags = [];
        const placedMarkers = [];
        const nudgeMarkerX = (rawX, rawY) => {
          let mxOut = Math.max(vx + 6, Math.min(vx + vw - 6, rawX));
          for (let pass = 0; pass < 4; pass++) {
            const clash = placedMarkers.some((m) => Math.abs(m.x - mxOut) < 9 && Math.abs(m.y - rawY) < 9);
            if (!clash) break;
            mxOut += (pass % 2 === 0 ? 1 : -1) * (5 + pass * 3);
            mxOut = Math.max(vx + 6, Math.min(vx + vw - 6, mxOut));
          }
          placedMarkers.push({ x: mxOut, y: rawY });
          return mxOut;
        };

        const hasKevinGlobal = Boolean(mapInfo.hasKevin || state.hasKevin || currentIdx > 1);
        const ctSolvedAll = Boolean(solvedMap.clocktower || (currentLvl && currentLvl.id === 'clocktower' && state.puzzleSolved));

        (lvl.npcs || []).forEach((npc) => {
          const spriteKind = npc.kind === 'alistair' || npc.kind === 'kevin' || npc.kind === 'clara'
            ? npc.kind
            : 'kevin';
          let drawX = npc.x;
          let drawY = npc.y;
          let isHidden = Boolean(npc.hidden);

          if (isActive) {
            const kevinAlreadyJoined = Boolean(npc.recruitsKevin && (state.hasKevin || idx < currentIdx || currentIdx > 1));
            if (kevinAlreadyJoined) isHidden = true;
          } else if (mapInfo.getNpcRoute) {
            const route = mapInfo.getNpcRoute(lvlId, npc, solvedMap, isSolved ? 3 : 0, hasKevinGlobal);
            isHidden = Boolean(route.hidden);
            if (route.nodes && route.nodes.length) {
              const dest = route.nodes[route.nodes.length - 1];
              drawX = dest.x;
              drawY = dest.y;
            }
            if (ctSolvedAll && lvlId !== 'clocktower') isHidden = true;
            if (!ctSolvedAll && lvlId === 'bazaar' && currentIdx >= 4 && solvedMap.bazaar) isHidden = true;
            if (!ctSolvedAll && lvlId === 'clocktower' && currentIdx < 4) isHidden = true;
          } else {
            const kevinAlreadyJoined = Boolean(npc.recruitsKevin && (state.hasKevin || idx < currentIdx || currentIdx > 1));
            if (kevinAlreadyJoined) isHidden = true;
          }

          if (isHidden) return;
          const ry = toY(drawY - 48);
          const rx = nudgeMarkerX(toX(drawX), ry);
          this.drawMapMarker(ctx, spriteKind, rx, ry, time);
          const nameLabel = spriteKind === 'alistair' ? 'Alistair' : spriteKind === 'clara' ? 'Clara' : 'Kevin';
          pendingTags.push({ x: rx, y: Math.max(vy + 2, ry - 15), text: nameLabel, col: '#93c5fd' });
        });

        // Active Chapter Companions (Felix, Kevin if recruited) & Mila's Real-Time Position
        if (isActive && state.player) {
          const p = state.player;
          const rawMy = toY(p.y + p.h * 0.45);
          const mx = nudgeMarkerX(toX(p.x + p.w * 0.5), rawMy);

          if (state.hasKevin && state.kevin) {
            const ky = toY(state.kevin.y + 18);
            const safeKx = nudgeMarkerX(toX(state.kevin.x + 12), ky);
            this.drawMapMarker(ctx, 'kevin', safeKx, ky, time);
            if (ctSolvedAll) {
              pendingTags.push({ x: safeKx, y: Math.max(vy + 2, ky - 15), text: 'Kevin', col: '#93c5fd' });
            }
          }

          if (state.felix) {
            const fy = toY(state.felix.y + 8);
            const fx = nudgeMarkerX(toX(state.felix.x + 10), fy);
            this.drawMapMarker(ctx, 'felix', fx, fy, time, state.felixHintTimer > 0);
            pendingTags.push({ x: fx, y: Math.max(vy + 2, fy - 13), text: 'Felix', col: '#ffd659' });
          }

          this.drawMapMarker(ctx, 'mila', mx, rawMy, time);
          pendingTags.push({ x: mx, y: Math.max(vy + 2, rawMy - 15), text: 'Mila', col: '#fff5bf' });
        }

        // De-conflict overlapping floating label tags cleanly before rendering
        const placedTags = [];
        const minTx = vx + 16;
        const maxTx = vx + vw - 16;
        const minTy = vy + 2;
        const maxTy = vy + vh - 9;
        pendingTags.forEach((tag) => {
          const baseX = Math.max(minTx, Math.min(maxTx, tag.x));
          const offsets = [
            [0, 0],
            [0, -9],
            [-28, 0],
            [28, 0],
            [0, 24],
            [-28, 24],
            [28, 24],
            [-56, 0],
            [0, 33],
            [-28, -9],
            [-56, 24]
          ];
          let bestX = baseX;
          let bestY = Math.max(minTy, Math.min(maxTy, tag.y));
          for (let i = 0; i < offsets.length; i++) {
            const cx = Math.max(minTx, Math.min(maxTx, baseX + offsets[i][0]));
            const cy = Math.max(minTy, Math.min(maxTy, tag.y + offsets[i][1]));
            const collides = placedTags.some((o) => Math.abs(o.x - cx) < 28 && Math.abs(o.y - cy) < 9);
            if (!collides) {
              bestX = cx;
              bestY = cy;
              break;
            }
          }
          placedTags.push({ x: bestX, y: bestY, text: tag.text, col: tag.col });
        });
        placedTags.forEach((tag) => {
          this.drawMapEntityLabel(ctx, tag.x, tag.y, tag.text, tag.col);
        });
      });
    }

    getKevinSpriteInfo(kevin, time) {
      const centerX = Math.round((kevin.x + kevin.w * 0.5) * 0.5);
      const feetY = Math.round((kevin.y + kevin.h) * 0.5);
      const speedX = Math.abs(kevin.vx || 0);
      const velY = kevin.vy || 0;

      let frame = 'kevin_idle0';
      if (kevin.nearBoost && speedX < 30 && Math.abs(velY) < 40) {
        frame = 'kevin_boost';
      } else if (Math.abs(velY) > 60) {
        frame = velY < 0 ? 'kevin_jump_up' : 'kevin_jump_fall';
      } else if (speedX > 22) {
        frame = 'kevin_run' + (Math.floor(time * 10) % 4);
      } else if (kevin.activity === 'celebrating' || kevin.activity === 'looking_up') {
        frame = 'kevin_happy' + (Math.floor(time * 4.2) % 2);
      } else {
        const idleCycle = [0, 1, 2, 0, 1, 3];
        frame = 'kevin_idle' + idleCycle[Math.floor(time * 2.5) % idleCycle.length];
      }

      return { frame, facing: kevin.facing || 1, centerX, feetY };
    }

    renderKevin(ctx, kevin, level, settings, time) {
      const info = this.getKevinSpriteInfo(kevin, time);
      if (settings.tier && settings.tier.shadows) {
        const floorInfo = this.getReflectionFloor(level, kevin.x + kevin.w * 0.5, kevin.y + kevin.h, time);
        if (floorInfo) {
          this.drawPixelShadow(ctx, info.centerX, floorInfo.floorY, 7, floorInfo.floorY - info.feetY);
        }
      }
      const spr = this.sprites.get(info.frame, info.facing);
      const drawY = info.feetY - spr.height;
      ctx.drawImage(spr, info.centerX - Math.floor(spr.width / 2), drawY);
      if ((kevin.activity === 'celebrating' || kevin.activity === 'looking_up') && Math.sin(time * 5.6 + info.centerX) > 0.25) {
        const bob = Math.floor(Math.sin(time * 4 + info.centerX) * 2);
        ctx.fillStyle = '#ffd659';
        ctx.fillRect(info.centerX - 1, drawY - 5 + bob, 2, 2);
        ctx.fillStyle = '#fff5bf';
        ctx.fillRect(info.centerX, drawY - 6 + bob, 1, 1);
      }
    }

    getMilaSpriteInfo(p, time) {
      const centerX = Math.round((p.x + p.w * 0.5) * 0.5);
      const feetY = Math.round((p.y + p.h) * 0.5);

      let frame = 'mila_idle0';
      if (p.crouching) {
        frame = 'mila_crouch';
      } else if (!p.onGround) {
        frame = p.vy < 45 ? 'mila_jump_up' : 'mila_jump_fall';
      } else if (Math.abs(p.vx) > 20) {
        frame = 'mila_run' + (Math.floor(time * 11) % 6);
      } else {
        const idleCycle = [0, 1, 2, 0, 1, 3];
        frame = 'mila_idle' + idleCycle[Math.floor(time * 2.5) % idleCycle.length];
      }

      return { frame, facing: p.facing || 1, centerX, feetY };
    }

    renderMila(ctx, p, level, warmth, isColdStorm, settings, time, lanternDir = null) {
      const info = this.getMilaSpriteInfo(p, time);
      const centerX = info.centerX;
      const feetY = info.feetY;

      if (settings.tier && settings.tier.shadows) {
        const floorInfo = this.getReflectionFloor(level, p.x + p.w * 0.5, p.y + p.h, time);
        if (floorInfo) {
          this.drawPixelShadow(ctx, centerX, floorInfo.floorY, 7, floorInfo.floorY - feetY);
        }
      }

      const spr = this.sprites.get(info.frame, info.facing);
      ctx.drawImage(spr, centerX - Math.floor(spr.width / 2), feetY - spr.height);

      // Held 16-bit Brass Hand-Lantern matching directional cone sweep
      const sweep = typeof lanternDir === 'number' ? lanternDir : (info.facing || 1);
      const dir = Math.abs(sweep) >= 0.12 ? (sweep >= 0 ? 1 : -1) : (info.facing || 1);
      const lanX = Math.round(centerX + dir * 7);
      const lanY = Math.round(feetY - (p.crouching ? 10 : 14));
      ctx.fillStyle = '#090d1e';
      ctx.fillRect(lanX - 2, lanY - 2, 4, 5);
      ctx.fillStyle = '#d97706';
      ctx.fillRect(lanX - 1, lanY - 2, 2, 1);
      ctx.fillRect(lanX - 1, lanY + 2, 2, 1);
      const lanBright = Math.floor(time * 9) % 2 === 0;
      ctx.fillStyle = lanBright ? '#fff5bf' : '#ffd659';
      ctx.fillRect(lanX - 1, lanY - 1, 2, 3);

      // Charming winter breath frost puff in snowy outdoor chapters!
      if (isColdStorm && !p.crouching) {
        const bPhase = (time * 0.7) % 1;
        if (bPhase < 0.35) {
          const dir = p.facing || 1;
          const bx = centerX + dir * (6 + Math.round(bPhase * 14));
          const by = feetY - 19 - Math.round(bPhase * 6);
          ctx.fillStyle = `rgba(226, 240, 255, ${(0.35 - bPhase) * 2.2})`;
          ctx.fillRect(bx, by, bPhase < 0.18 ? 2 : 3, 2);
        }
      }
    }

    renderPortraitCanvas(canvas, speakerId, expr = 'neutral', facing = 1, mouth = 0) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      this.enforceCrisp(ctx);
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      const spr = this.sprites.getPortrait
        ? this.sprites.getPortrait(speakerId, expr, facing, mouth)
        : (this.sprites.portraits[speakerId] || this.sprites.portraits.mila);
      if (spr) {
        // Exact integer scaling (32x32 pixel portrait -> 160x160 or 128x128 canvas)
        ctx.drawImage(spr, 0, 0, spr.width, spr.height, 0, 0, canvas.width, canvas.height);
      }
    }

    renderDualPortraits(leftSpec, rightSpec) {
      const leftCanvas = document.getElementById('dialogue-portrait-left');
      const rightCanvas = document.getElementById('dialogue-portrait-right');
      if (leftSpec && leftCanvas) {
        this.renderPortraitCanvas(leftCanvas, leftSpec.id, leftSpec.expr || 'neutral', 1, leftSpec.mouth || 0);
      }
      if (rightSpec && rightCanvas) {
        this.renderPortraitCanvas(rightCanvas, rightSpec.id, rightSpec.expr || 'neutral', -1, rightSpec.mouth || 0);
      }
    }

    // =========================================================================
    // MULTI-STAGE ANIMATED 16-BIT ENDING CINEMATIC SEQUENCE
    // Stage 0 (0.0-4.2s): Giant Clockface ticks to XII + Bright Golden Flash!
    // Stage 1 (4.2-8.8s): Warm Lights Cascade Down Across All Snowy Roofs!
    // Stage 2 (8.8s+): Townspeople Step Into Square + Mila, Kevin, Clara,
    //                  Alistair & Felix Celebrate Under Fireworks & Gold Dust!
    // =========================================================================
    renderEndingCinematic(cin, settings) {
      const ctx = this.ctx;
      this.enforceCrisp(ctx);
      const eff = this.withEffectiveSettings(settings);
      const t = cin.t;

      if (t < 4.2) {
        this.renderCinematicClockAwakening(ctx, cin, t, eff);
      } else if (t < 8.8) {
        this.renderCinematicWarmthCascade(ctx, cin, t - 4.2, eff);
      } else {
        this.renderCinematicTownCelebration(ctx, cin, t - 8.8, eff);
      }

      // Smooth stepped black vignette fade transitions between stages!
      const fadeAt = (edge) => {
        const d = Math.abs(t - edge);
        if (d < 0.35) {
          const a = Math.round((1 - d / 0.35) * 6) / 6;
          ctx.fillStyle = `rgba(6, 10, 23, ${a})`;
          ctx.fillRect(0, 0, this.W, this.H);
        }
      };
      if (t < 0.45) {
        const a = Math.round((1 - t / 0.45) * 6) / 6;
        ctx.fillStyle = `rgba(255, 245, 191, ${a})`;
        ctx.fillRect(0, 0, this.W, this.H);
      }
      fadeAt(4.2);
      fadeAt(8.8);
    }

    // STAGE 0: Close-up Monumental Great Clockface Ticking Forward to Midnight!
    renderCinematicClockAwakening(ctx, cin, t, settings) {
      const struck = t >= 2.65;
      const postT = Math.max(0, t - 2.65);

      this.drawDitheredSky(
        ctx,
        struck
          ? ['#181430', '#2b1d3b', '#472a36', '#693c28']
          : ['#060a18', '#0c132e', '#141f47', '#1c2b5e']
      );

      // Colossal Rotating Golden Clockwork Gears behind the Great Dial
      const gSpeed = struck ? 0.65 : 0.14;
      this.drawPixelGear(ctx, 118, 92, 'lg', t * gSpeed);
      this.drawPixelGear(ctx, 524, 96, 'lg', -t * gSpeed);
      this.drawPixelGear(ctx, 140, 272, 'md', -t * gSpeed * 1.4);
      this.drawPixelGear(ctx, 502, 268, 'md', t * gSpeed * 1.4);
      this.drawPixelGear(ctx, 64, 184, 'md', -t * gSpeed * 1.1);
      this.drawPixelGear(ctx, 576, 184, 'md', t * gSpeed * 1.1);

      const cx = 320;
      const cy = 166;
      if (settings.bloom && struck) {
        this.drawGlow(ctx, 'gold_xl', cx, cy);
      }

      // Monumental Great Clockface (r=108)
      this.drawPixelCircle(ctx, cx, cy, 110, '#090d1e');
      this.drawPixelCircle(ctx, cx, cy, 108, '#b5630a');
      this.drawPixelRing(ctx, cx, cy, 108, 100, '#ffd659');
      this.drawPixelRing(ctx, cx, cy, 101, 98, '#fff5bf');
      this.drawPixelCircle(ctx, cx, cy, 97, struck ? '#3b2412' : '#0e1736');
      this.drawPixelRing(ctx, cx, cy, 94, 90, struck ? '#ffd659' : '#2c417a');

      // Radial stained-glass spokes & inner gear
      for (let i = 0; i < 12; i++) {
        const a = (i * Math.PI) / 6;
        this.drawPixelLine(
          ctx,
          cx,
          cy,
          cx + Math.cos(a) * 90,
          cy + Math.sin(a) * 90,
          struck ? '#784c14' : '#1b2b59',
          2
        );
      }
      this.drawPixelGear(ctx, cx, cy, 'md', t * (struck ? 0.55 : 0.08));

      // Crisp Golden Hour Markers (XII, III, VI, IX)
      ctx.fillStyle = '#fff5bf';
      // XII
      ctx.fillRect(cx - 8, cy - 84, 4, 14);
      ctx.fillRect(cx - 1, cy - 84, 3, 14);
      ctx.fillRect(cx + 5, cy - 84, 3, 14);
      // III
      ctx.fillRect(cx + 72, cy - 4, 14, 8);
      // VI
      ctx.fillRect(cx - 4, cy + 72, 8, 14);
      // IX
      ctx.fillRect(cx - 86, cy - 4, 14, 8);

      // Ticking Minute Hand (steps sharply at t=0.6, 1.3, 2.0, 2.65 -> XII!)
      let minStep = -3;
      if (t >= 2.65) minStep = 0;
      else if (t >= 2.0) minStep = -1;
      else if (t >= 1.3) minStep = -2;
      else if (t >= 0.6) minStep = -2.5;
      // After midnight strike, tick forward happily!
      const extraTick = struck ? Math.floor(postT * 2.5) * 0.055 : 0;
      const minAng = minStep * 0.14 + extraTick;
      const hourAng = struck ? extraTick * 0.15 : minStep * 0.04;

      // Hour Hand (Crimson & Gold)
      this.drawPixelLine(ctx, cx, cy, cx + Math.sin(hourAng) * 54, cy - Math.cos(hourAng) * 54, '#d63644', 5);
      this.drawPixelLine(ctx, cx, cy, cx + Math.sin(hourAng) * 52, cy - Math.cos(hourAng) * 52, '#ff7482', 2);
      // Minute Hand (Radiant Gold)
      this.drawPixelLine(ctx, cx, cy, cx + Math.sin(minAng) * 76, cy - Math.cos(minAng) * 76, '#ffd659', 4);
      this.drawPixelLine(ctx, cx, cy, cx + Math.sin(minAng) * 74, cy - Math.cos(minAng) * 74, '#fff5bf', 2);
      this.drawPixelCircle(ctx, cx, cy, 8, '#090d1e');
      this.drawPixelCircle(ctx, cx, cy, 6, '#ffd659');
      this.drawPixelCircle(ctx, cx - 1, cy - 1, 2, '#ffffff');

      // Expanding Golden Shockwave Rings + Bright Golden Flash on Midnight Strike!
      if (struck) {
        const ringR = Math.round(24 + postT * 260);
        if (ringR < 380) {
          this.drawPixelRing(ctx, cx, cy, ringR, Math.max(0, ringR - 6), '#ffd659');
          this.drawPixelRing(ctx, cx, cy, Math.max(0, ringR - 14), Math.max(0, ringR - 17), '#fff5bf');
        }
        // Golden spark burst
        for (let i = 0; i < 24; i++) {
          const a = (i / 24) * Math.PI * 2 + postT * 0.4;
          const dist = 30 + postT * (140 + (i % 3) * 45);
          const sx = Math.round(cx + Math.cos(a) * dist);
          const sy = Math.round(cy + Math.sin(a) * dist);
          ctx.fillStyle = i % 2 === 0 ? '#fff5bf' : '#ffd659';
          ctx.fillRect(sx, sy, 3, 3);
        }
        // Bright golden screen flash decaying smoothly
        if (postT < 0.75) {
          const flashA = Math.max(0, (1 - postT / 0.75) * 0.85);
          ctx.fillStyle = `rgba(255, 245, 191, ${flashA.toFixed(2)})`;
          ctx.fillRect(0, 0, this.W, this.H);
        }
      }
    }

    // STAGE 1: Warm Golden Light Cascades Down From the Clocktower Across All Snowy Roofs!
    renderCinematicWarmthCascade(ctx, cin, st, settings) {
      const progress = Math.min(1, st / 4.2);

      // Twilight sky warming gently with festive aurora!
      this.drawDitheredSky(ctx, ['#060b1e', '#0c1538', '#152254', '#22316b', '#333b6e']);
      this.drawPixelAurora(ctx, cin.t, 40);
      this.drawTwinklingStars(ctx, cin.t, 0);
      this.drawPixelMoon(ctx, 545, 50, '#0c1538', settings.bloom);

      // Far snowy alpine mountains
      for (let mx = 0; mx < this.W; mx += 2) {
        const p1 = Math.abs(((mx + 40) % 220) - 110) * 0.46;
        const my = Math.round(268 - p1);
        ctx.fillStyle = '#0d1736';
        ctx.fillRect(mx, my, 2, this.H - my);
      }

      // Majestic Fully Awakened Grand Clocktower perched in Center!
      this.drawGrandClocktowerFull(ctx, 320, 294, cin.t, 1.0, false, settings.bloom);

      // Sweeping Cascade Radius radiating outward from Clocktower window (320, 146)!
      const waveDist = progress * 380;

      // 7 Snowy European Houses across the Valley — lighting up in sequence as golden wave hits them!
      const valleyHouses = [
        { x: 6, w: 86, h: 78, roof: 34, seed: 0 },
        { x: 88, w: 82, h: 68, roof: 30, seed: 1 },
        { x: 164, w: 84, h: 74, roof: 32, seed: 2 },
        { x: 242, w: 72, h: 60, roof: 26, seed: 3 },
        { x: 326, w: 72, h: 60, roof: 26, seed: 4 },
        { x: 392, w: 84, h: 74, roof: 32, seed: 5 },
        { x: 470, w: 82, h: 68, roof: 30, seed: 6 },
        { x: 548, w: 86, h: 78, roof: 34, seed: 7 }
      ];
      valleyHouses.forEach((hb) => {
        const hCenter = hb.x + hb.w * 0.5;
        const isWarmed = Math.abs(hCenter - 320) <= waveDist;
        this.drawPixelTownhouse(ctx, hb.x, 316, hb.w, hb.h, hb.roof, isWarmed, settings.bloom, hb.seed, cin.t, 0.3);
      });

      // Street Lanterns igniting along the snowy avenue as the golden wave sweeps past!
      const lFrame = Math.floor(cin.t * 6) % 4;
      [62, 168, 270, 370, 472, 578].forEach((lx) => {
        const lit = Math.abs(lx - 320) <= waveDist;
        if (lit && settings.bloom) {
          this.drawGlow(ctx, 'amber_md', lx, 274);
        }
        const spr = this.atlas.props[lit ? 'lantern_lit' + lFrame : 'lantern_unlit'];
        ctx.drawImage(spr, lx - Math.floor(spr.width / 2), 318 - spr.height);
      });

      // Snowy Cobble Ground
      for (let gx = 0; gx < this.W; gx += 16) {
        ctx.drawImage(this.atlas.tiles.snow_top, gx, 316);
        ctx.drawImage(this.atlas.tiles.snow_body, gx, 332);
        ctx.drawImage(this.atlas.tiles.snow_body, gx, 348);
      }

      // Luminous Cascading Streams of Golden Light Droplets Pouring Out of the Tower Window!
      const dialX = 320;
      const dialY = 146;
      for (let i = 0; i < 42; i++) {
        const streamProgress = ((st * 0.85 + (i * 0.07)) % 1.15);
        if (streamProgress > 1) continue;
        const side = i % 2 === 0 ? -1 : 1;
        const spread = 45 + ((i * 37) % 275);
        const px = Math.round(dialX + side * spread * streamProgress);
        const py = Math.round(dialY + streamProgress * streamProgress * 155 - Math.sin(streamProgress * Math.PI) * 28);
        ctx.fillStyle = i % 3 === 0 ? '#fff5bf' : '#ffd659';
        ctx.fillRect(px, py, 3, 3);
        ctx.fillStyle = '#f59e0b';
        ctx.fillRect(px - side * 2, py - 2, 2, 2);
      }

      // Expanding Golden Light Wave Arc across Rooftops
      if (waveDist < 360) {
        this.drawPixelRing(ctx, dialX, dialY + 20, Math.round(waveDist), Math.max(0, Math.round(waveDist) - 3), '#ffd659');
      }

      this.drawSnow(ctx, settings, 1);
    }

    // STAGE 2 & 3: Townspeople Step Into Square + Mila, Kevin, Clara, Alistair & Felix Under Fireworks!
    renderCinematicTownCelebration(ctx, cin, st, settings) {
      // Warm Festive Starry New Year's Eve Sky + Aurora
      this.drawDitheredSky(ctx, ['#060b1d', '#0c1538', '#152354', '#21326e', '#2d3b75']);
      this.drawPixelAurora(ctx, cin.t, 90);
      this.drawTwinklingStars(ctx, cin.t, 0);
      this.drawPixelMoon(ctx, 565, 44, '#0c1538', settings.bloom);

      // Radiant Grand Clocktower Towering Proudly Behind the Square
      this.drawGrandClocktowerFull(ctx, 320, 294, cin.t, 1.0, false, settings.bloom);

      // Festive 16-bit Pixel Fireworks Exploding Across the Sky!
      this.renderCinematicFireworks(ctx, cin, settings);

      // Glowing Village Houses Flanking the Town Square
      this.drawPixelTownhouse(ctx, 4, 304, 96, 86, 34, true, settings.bloom, 0, cin.t, 0.2);
      this.drawPixelTownhouse(ctx, 98, 304, 88, 76, 30, true, settings.bloom, 1, cin.t, 0.2);
      this.drawPixelTownhouse(ctx, 452, 304, 88, 76, 30, true, settings.bloom, 2, cin.t, 0.2);
      this.drawPixelTownhouse(ctx, 538, 304, 98, 88, 34, true, settings.bloom, 3, cin.t, 0.2);

      // Overhead Festive New Year's Fairy Light Garlands Spanning the Square!
      [
        [80, 270, 214],
        [370, 560, 214]
      ].forEach(([x1, x2, cy]) => {
        for (let px = x1; px <= x2; px += 2) {
          const u = (px - x1) / (x2 - x1);
          const sag = Math.round(Math.sin(u * Math.PI) * 16);
          ctx.fillStyle = '#1e293b';
          ctx.fillRect(px, cy + sag, 2, 1);
          if ((px - x1) % 14 === 0) {
            const cols = ['#ffd659', '#ff7482', '#5eead4', '#fff5bf'];
            ctx.fillStyle = cols[(Math.floor(px / 14) + Math.floor(cin.t * 3)) % cols.length];
            ctx.fillRect(px, cy + sag + 1, 2, 2);
          }
        }
      });

      // Glowing Victorian Square Lanterns
      const lFrame = Math.floor(cin.t * 6) % 4;
      [186, 454].forEach((lx) => {
        if (settings.bloom) this.drawGlow(ctx, 'gold_md', lx, 260);
        const spr = this.atlas.props['lantern_lit' + lFrame];
        ctx.drawImage(spr, lx - Math.floor(spr.width / 2), 304 - spr.height);
      });

      // Snowy Plaza Cobblestone Ground
      for (let gx = 0; gx < this.W; gx += 16) {
        ctx.drawImage(this.atlas.tiles.cobble_top, gx, 304);
        ctx.drawImage(this.atlas.tiles.cobble_body, gx, 320);
        ctx.drawImage(this.atlas.tiles.cobble_body, gx, 336);
        ctx.drawImage(this.atlas.tiles.cobble_body, gx, 352);
      }

      // Townspeople Stepping Joyfully Out of Their Doorways Into the Square!
      const walkT = Math.min(1, st / 2.4);
      const easeOut = 1 - (1 - walkT) * (1 - walkT);
      const villagers = [
        { id: 0, startX: 64, endX: 112, facing: 1 },
        { id: 1, startX: 148, endX: 156, facing: 1 },
        { id: 2, startX: 20, endX: 74, facing: 1 },
        { id: 3, startX: 492, endX: 484, facing: -1 },
        { id: 4, startX: 575, endX: 530, facing: -1 }
      ];
      villagers.forEach((v, idx) => {
        const vx = Math.round(v.startX + (v.endX - v.startX) * easeOut);
        const fIdx = Math.floor(cin.t * 4.5 + idx) % 2;
        const spr = this.sprites.get('villager' + v.id + '_' + fIdx, v.facing);
        ctx.drawImage(spr, vx - Math.floor(spr.width / 2), 304 - spr.height);
        // Tiny joyful cheering gold sparkles above villagers once in square!
        if (walkT >= 0.9 && (Math.floor(cin.t * 3 + idx) % 2 === 0)) {
          ctx.fillStyle = idx % 2 === 0 ? '#ffd659' : '#ff7482';
          ctx.fillRect(vx - 1, 270 - (Math.floor(cin.t * 10 + idx * 5) % 6), 2, 2);
        }
      });

      // CENTERPIECE HERO CAST SMILING TOGETHER IN THE GLOWING SQUARE!
      const cheerF = Math.floor(cin.t * 3.4) % 2;
      const groundY = 304;

      // Warm golden floor aura around our heroes
      if (settings.bloom) {
        this.drawGlow(ctx, 'gold_xl', 320, 286);
      }

      // Master Alistair standing warmly left of center with his pocket lantern!
      const alistairSpr = this.sprites.get('alistair_stand' + cheerF, 1);
      ctx.drawImage(alistairSpr, 232 - 12, groundY - alistairSpr.height);

      // Kevin cheering happily beside Mila!
      const kevinSpr = this.sprites.get('kevin_happy' + cheerF, 1);
      ctx.drawImage(kevinSpr, 274 - 12, groundY - kevinSpr.height);

      // Mila smiling warmly & waving right in the center!
      const milaSpr = this.sprites.get('mila_happy' + cheerF, 1);
      ctx.drawImage(milaSpr, 316 - 12, groundY - milaSpr.height);

      // Felix happily hopping & purring beside Mila's boots with golden glowing eyes!
      const felixHop = Math.max(0, Math.round(Math.sin(cin.t * 6.2) * 7));
      const felixKey = felixHop > 2 ? 'felix_glow_jump_up' : 'felix_glow_idle' + (Math.floor(cin.t * 4) % 3);
      const felixSpr = this.sprites.get(felixKey, -1);
      ctx.drawImage(felixSpr, 344 - 10, groundY - felixSpr.height - felixHop);

      // Mrs. Clara beaming warmly on the right with her steaming gingerbread cookies!
      const claraSpr = this.sprites.get('clara_idle' + (Math.floor(cin.t * 2.6) % 4), -1);
      ctx.drawImage(claraSpr, 384 - 12, groundY - claraSpr.height);

      // Shower of Shimmering Falling Golden Particles & Gentle Snow!
      cin.goldDust.forEach((gd) => {
        const gx = Math.round(gd.x);
        const gy = Math.round(gd.y);
        ctx.fillStyle = gd.color;
        if (gd.cross) {
          ctx.fillRect(gx, gy - 1, 1, 3);
          ctx.fillRect(gx - 1, gy, 3, 1);
        } else {
          ctx.fillRect(gx, gy, gd.size, gd.size);
        }
      });
      this.drawSnow(ctx, settings, 1);
    }

    renderCinematicFireworks(ctx, cin, settings) {
      cin.fireworks.forEach((fw) => {
        if (fw.phase === 'rocket') {
          const rx = Math.round(fw.x);
          const ry = Math.round(fw.y);
          ctx.fillStyle = '#fff5bf';
          ctx.fillRect(rx, ry, 2, 4);
          ctx.fillStyle = fw.color;
          ctx.fillRect(rx, ry + 4, 2, 4);
        } else {
          if (settings.bloom && fw.age < 0.35) {
            this.drawGlow(ctx, 'gold_md', fw.x, fw.y);
          }
          fw.sparks.forEach((sp) => {
            if (sp.life <= 0) return;
            const alpha = Math.max(0, Math.min(1, sp.life / sp.maxLife));
            ctx.globalAlpha = alpha;
            ctx.fillStyle = sp.life > sp.maxLife * 0.65 ? '#ffffff' : sp.color;
            const sx = Math.round(sp.x);
            const sy = Math.round(sp.y);
            ctx.fillRect(sx, sy, sp.size, sp.size);
          });
          ctx.globalAlpha = 1;
        }
      });
    }
  }

  global.CW = global.CW || {};
  global.CW.GameRenderer = GameRenderer;
})(window);

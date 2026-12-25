(function (global) {
  'use strict';

  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.musicGain = null;
      this.sfxGain = null;
      this.windFilter = null;
      this.windGain = null;
      this.initialized = false;
      this.musicTimer = null;
      this.noteIndex = 0;
      this.mood = 'menu';

      // Dual Custom Looping BGM Tracks:
      // Track 1 (menu): Newest uploaded track (Splash Screen & Main Menu)
      // Track 2 (gameplay): First/previous uploaded track (Cutscenes, Levels & Finale)
      this.tracks = {
        menu: this.createTrack('assets/bgm_menu.mp3'),
        gameplay: this.createTrack('assets/bgm_gameplay.mp3')
      };
      // Pooled MP3 SFX channels (Polar Express Sleigh Bell & Achievement Unlock — zero Web Audio synth)
      this.bellPool = this.createSfxPool('assets/sleigh_bell.mp3', 4);
      this.bellPoolIdx = 0;
      this.hasSilverBell = false;
      this.bellCount = 0;

      this.achievementPool = this.createSfxPool('assets/achievement.mp3', 4);
      this.achievementPoolIdx = 0;
      this.achievementCount = 0;
      this.trackStates = {
        menu: { playing: false, failed: false, fade: 0, primed: false },
        gameplay: { playing: false, failed: false, fade: 0, primed: false }
      };
      ['menu', 'gameplay'].forEach((key) => {
        this.tracks[key].addEventListener('error', () => {
          this.trackStates[key].failed = true;
          if (this.activeTrackKey === key) {
            this.bgmFailed = true;
            if (this.initialized && !this.musicTimer) {
              this.startMusicLoop();
            }
          }
        });
      });

      this.activeTrackKey = 'menu';
      this.bgm = this.tracks.menu;
      this.bgmPlaying = false;
      this.bgmFailed = false;
      this.bgmMuted = false;
      this.fadeInterval = null;
      this.transitionPhase = 'idle'; // 'idle' | 'fading_out' | 'fading_in'
      this.transitionTarget = null;

      this.settings = {
        master: 0.75,
        music: 0.7,
        sfx: 0.85
      };

      // Gentle bittersweet-to-hopeful music box melodies
      this.melodies = {
        menu: [523.25, 659.25, 587.33, 493.88, 440.0, 523.25, 659.25, 783.99],
        workshop: [440.0, 523.25, 659.25, 523.25, 493.88, 587.33, 440.0, 392.0],
        streets: [440.0, 493.88, 523.25, 659.25, 587.33, 523.25, 493.88, 392.0],
        bazaar: [523.25, 587.33, 659.25, 783.99, 659.25, 587.33, 523.25, 659.25],
        rooftops: [392.0, 493.88, 587.33, 783.99, 659.25, 587.33, 493.88, 440.0],
        clocktower: [329.63, 440.0, 493.88, 659.25, 587.33, 523.25, 493.88, 440.0],
        finale: [523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 880.0, 1046.5]
      };
    }

    createTrack(src) {
      const el = new Audio(src);
      el.loop = true;
      el.preload = 'auto';
      el.volume = 0;
      return el;
    }

    createSfxPool(src, size = 4) {
      const pool = [];
      for (let i = 0; i < size; i++) {
        const el = new Audio(src);
        el.preload = 'auto';
        el.volume = 0.6;
        pool.push(el);
      }
      return pool;
    }

    getEffectiveSfxVolume(scale = 0.85) {
      return Math.max(0, Math.min(1, this.settings.master * this.settings.sfx * scale));
    }

    playPooledSfx(pool, idxProp, countProp, scale = 0.85) {
      if (!pool || !pool.length) return;
      const vol = this.getEffectiveSfxVolume(scale);
      const el = pool[this[idxProp] % pool.length];
      this[idxProp]++;
      try {
        el.currentTime = 0;
      } catch (e) {}
      el.volume = vol;
      el.muted = vol <= 0.001;
      this[countProp]++;
      this.updateBellTelemetry();
      if (!el.muted) {
        const p = el.play();
        if (p && typeof p.catch === 'function') {
          p.catch(() => {});
        }
      }
    }

    boot() {
      // Preload BGM tracks and pooled MP3 SFX immediately at boot
      ['menu', 'gameplay'].forEach((key) => {
        const el = this.tracks[key];
        if (el && el.readyState === 0) {
          try {
            el.load();
          } catch (e) {
            // Ignore browser preload constraints
          }
        }
      });
      [this.bellPool, this.achievementPool].forEach((pool) => {
        if (pool && pool[0] && pool[0].readyState === 0) {
          try {
            pool[0].load();
          } catch (e) {}
        }
      });
      this.applyVolumes();
      this.startTrack(this.activeTrackKey, 600);
      this.updateAudioPill();
      this.updateBellTelemetry();
    }

    isUnlockedAndPlaying() {
      const webAudioReady = !!(this.initialized && this.ctx && this.ctx.state === 'running');
      const curEl = this.tracks[this.activeTrackKey];
      const curSt = this.trackStates[this.activeTrackKey];
      const mediaReady = !!(curSt && (curSt.failed || (curSt.playing && curEl && !curEl.paused)));
      return webAudioReady && mediaReady;
    }

    unlockFromGesture() {
      this.init();
      return this.isUnlockedAndPlaying();
    }

    init() {
      if (!this.initialized) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
          this.masterGain = this.ctx.createGain();
          this.musicGain = this.ctx.createGain();
          this.sfxGain = this.ctx.createGain();

          this.musicGain.connect(this.masterGain);
          this.sfxGain.connect(this.masterGain);
          this.masterGain.connect(this.ctx.destination);

          this.setupWinterWind();
          this.initialized = true;
        }
      } else if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }

      this.primeInactiveTracks();
      this.applyVolumes();
      this.startBgm();
      this.updateAudioPill();
    }

    primeInactiveTracks() {
      // Silently unlock inactive HTMLAudioElements inside the user gesture so deferred track switches succeed cleanly
      ['menu', 'gameplay'].forEach((key) => {
        if (key === this.activeTrackKey || key === this.transitionTarget) return;
        const el = this.tracks[key];
        const st = this.trackStates[key];
        if (!el || st.primed || st.failed) return;
        st.primed = true;
        el.muted = true;
        el.volume = 0;
        const p = el.play();
        if (p && typeof p.then === 'function') {
          p.then(() => {
            if (this.activeTrackKey !== key && this.transitionTarget !== key) {
              el.pause();
              el.currentTime = 0;
            }
            this.applyVolumes();
          }).catch(() => {
            st.primed = false;
            this.applyVolumes();
          });
        }
      });
    }

    clearFadeInterval() {
      if (this.fadeInterval) {
        clearInterval(this.fadeInterval);
        this.fadeInterval = null;
      }
    }

    stopTrackImmediate(key) {
      const el = this.tracks[key];
      const st = this.trackStates[key];
      if (!el || !st) return;
      if (!el.paused) el.pause();
      try {
        el.currentTime = 0;
      } catch (e) {
        // Ignore if metadata not yet loaded
      }
      st.playing = false;
      st.fade = 0;
    }

    startBgm() {
      this.startTrack(this.activeTrackKey, 600);
    }

    startTrack(key, fadeInMs = 500) {
      const targetKey = this.tracks[key] ? key : 'menu';
      const otherKey = targetKey === 'menu' ? 'gameplay' : 'menu';
      this.stopTrackImmediate(otherKey);

      this.activeTrackKey = targetKey;
      this.bgm = this.tracks[targetKey];
      const st = this.trackStates[targetKey];
      this.bgmFailed = st.failed;

      if (st.failed || !this.bgm) {
        if (this.initialized && !this.musicTimer) {
          this.startMusicLoop();
        }
        return;
      }

      if (st.playing && !this.bgm.paused && this.transitionPhase !== 'fading_in') {
        this.bgmPlaying = true;
        return;
      }

      if (this.bgm.paused) {
        st.fade = 0.04;
      }
      this.applyVolumes();

      const playPromise = this.bgm.play();
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (this.activeTrackKey !== targetKey && this.transitionTarget !== targetKey) {
              this.bgm.pause();
              return;
            }
            st.playing = true;
            st.primed = true;
            this.bgmPlaying = true;
            this.bgmFailed = false;
            if (this.musicTimer) {
              clearInterval(this.musicTimer);
              this.musicTimer = null;
            }
            this.fadeInTrack(targetKey, fadeInMs);
            this.updateAudioPill();
          })
          .catch(() => {
            // Browser blocked autoplay before user interaction; next gesture will trigger startBgm()
          });
      } else {
        st.playing = true;
        st.primed = true;
        this.bgmPlaying = true;
        this.fadeInTrack(targetKey, fadeInMs);
        this.updateAudioPill();
      }
    }

    fadeInTrack(key, fadeInMs = 500) {
      this.clearFadeInterval();
      const st = this.trackStates[key];
      if (!st) return;
      this.transitionPhase = 'fading_in';
      st.fade = Math.max(0.04, st.fade);
      this.applyVolumes();

      const stepMs = 30;
      const stepDelta = stepMs / Math.max(120, fadeInMs);
      this.fadeInterval = setInterval(() => {
        if (this.activeTrackKey !== key) {
          this.clearFadeInterval();
          return;
        }
        st.fade = Math.min(1, st.fade + stepDelta);
        this.applyVolumes();
        if (st.fade >= 1) {
          this.clearFadeInterval();
          this.transitionPhase = 'idle';
          this.transitionTarget = null;
        }
      }, stepMs);
    }

    transitionToTrack(targetKey, fadeOutMs = 520, fadeInMs = 420) {
      const nextKey = this.tracks[targetKey] ? targetKey : 'menu';
      if (this.activeTrackKey === nextKey && this.transitionPhase !== 'fading_out') {
        return;
      }
      if (this.transitionTarget === nextKey && (this.transitionPhase === 'fading_out' || this.transitionPhase === 'fading_in')) {
        return;
      }

      this.clearFadeInterval();
      this.transitionTarget = nextKey;

      const prevKey = this.activeTrackKey;
      const prevEl = this.tracks[prevKey];
      const prevSt = this.trackStates[prevKey];

      if (!this.initialized) {
        this.stopTrackImmediate(prevKey);
        this.activeTrackKey = nextKey;
        this.bgm = this.tracks[nextKey];
        this.transitionPhase = 'idle';
        this.transitionTarget = null;
        this.bgmPlaying = false;
        this.bgmFailed = this.trackStates[nextKey].failed;
        return;
      }

      // Smoothly fade out current track before cleanly triggering and fading in the new track
      if (prevEl && prevSt && !prevEl.paused && prevSt.fade > 0.02) {
        this.transitionPhase = 'fading_out';
        const stepMs = 30;
        const stepDelta = stepMs / Math.max(120, fadeOutMs);
        this.fadeInterval = setInterval(() => {
          prevSt.fade = Math.max(0, prevSt.fade - stepDelta);
          this.applyVolumes();
          if (prevSt.fade <= 0) {
            this.clearFadeInterval();
            this.stopTrackImmediate(prevKey);
            this.activeTrackKey = nextKey;
            this.bgm = this.tracks[nextKey];
            this.transitionTarget = null;
            this.startTrack(nextKey, fadeInMs);
          }
        }, stepMs);
      } else {
        this.stopTrackImmediate(prevKey);
        this.activeTrackKey = nextKey;
        this.bgm = this.tracks[nextKey];
        this.transitionTarget = null;
        this.startTrack(nextKey, fadeInMs);
      }
    }

    toggleMusicMute() {
      const curSt = this.trackStates[this.activeTrackKey];
      if (!this.initialized || (!curSt.failed && (!curSt.playing || this.bgm.paused))) {
        this.bgmMuted = false;
        this.init();
        return false;
      }
      this.bgmMuted = !this.bgmMuted;
      this.applyVolumes();
      this.updateAudioPill();
      return this.bgmMuted;
    }

    updateAudioPill() {
      const pill = document.getElementById('menu-audio-pill');
      if (!pill) return;
      const span = pill.querySelector('span[data-i18n]');
      const effectiveVol = this.settings.master * this.settings.music;
      const isMuted = this.bgmMuted || effectiveVol <= 0.001;
      const curSt = this.trackStates[this.activeTrackKey];
      const curEl = this.tracks[this.activeTrackKey];
      const anyPlaying = this.bgmPlaying || !!(curSt && curSt.playing && curEl && !curEl.paused);
      const isActive = anyPlaying && !isMuted;

      pill.classList.toggle('active', isActive);
      if (span && global.CW && global.CW.i18n) {
        const key = !anyPlaying && !this.initialized
          ? 'menu.soundHint'
          : isMuted
            ? 'menu.soundMuted'
            : anyPlaying
              ? 'menu.soundActive'
              : 'menu.soundHint';
        span.setAttribute('data-i18n', key);
        span.textContent = global.CW.i18n.t(key);
      }
    }

    applyVolumes() {
      const effectiveMusic = this.bgmMuted ? 0 : Math.max(0, Math.min(1, this.settings.master * this.settings.music));
      ['menu', 'gameplay'].forEach((key) => {
        const el = this.tracks[key];
        const st = this.trackStates[key];
        if (!el || !st) return;
        const target = effectiveMusic * 0.56 * st.fade;
        el.volume = Math.max(0, Math.min(1, target));
        el.muted = effectiveMusic <= 0.001;
      });

      const shell = document.getElementById('game-shell');
      if (shell) {
        const menuActive = this.tracks.menu && !this.tracks.menu.paused;
        const gameActive = this.tracks.gameplay && !this.tracks.gameplay.paused;
        const playingLabel = (menuActive && gameActive)
          ? 'both'
          : menuActive
            ? 'menu'
            : gameActive
              ? 'gameplay'
              : 'none';
        shell.setAttribute('data-bgm-track', this.activeTrackKey);
        shell.setAttribute('data-bgm-phase', this.transitionPhase);
        shell.setAttribute('data-bgm-playing', playingLabel);
        shell.setAttribute('data-bgm-menu-vol', (this.tracks.menu ? this.tracks.menu.volume : 0).toFixed(2));
        shell.setAttribute('data-bgm-gameplay-vol', (this.tracks.gameplay ? this.tracks.gameplay.volume : 0).toFixed(2));
      }

      const sfxVol = this.getEffectiveSfxVolume(0.85);
      [this.bellPool, this.achievementPool].forEach((pool) => {
        if (!pool) return;
        pool.forEach((s) => {
          s.volume = sfxVol;
          s.muted = sfxVol <= 0.001;
        });
      });
      this.updateBellTelemetry();

      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.settings.master, now, 0.04);
      this.musicGain.gain.setTargetAtTime(this.bgmMuted ? 0 : this.settings.music * 0.65, now, 0.04);
      this.sfxGain.gain.setTargetAtTime(this.settings.sfx, now, 0.04);
    }

    setVolumes({ master, music, sfx }) {
      if (master !== undefined) this.settings.master = master;
      if (music !== undefined) {
        this.settings.music = music;
        if (music > 0 && this.bgmMuted) this.bgmMuted = false;
      }
      if (sfx !== undefined) this.settings.sfx = sfx;
      this.applyVolumes();
      this.updateAudioPill();
    }

    setMood(mood) {
      this.mood = this.melodies[mood] ? mood : 'menu';
      const targetTrack = this.mood === 'menu' ? 'menu' : 'gameplay';
      this.transitionToTrack(targetTrack, 520, 420);
    }

    setWindIntensity(level) {
      if (!this.initialized || !this.windFilter || !this.windGain) return;
      const now = this.ctx.currentTime;
      const clamped = Math.max(0.15, Math.min(1.5, level));
      this.windFilter.frequency.setTargetAtTime(260 + clamped * 320, now, 0.25);
      this.windGain.gain.setTargetAtTime(0.045 + clamped * 0.065, now, 0.25);
    }

    setupWinterWind() {
      const sampleRate = this.ctx.sampleRate;
      const bufferSize = sampleRate * 3;
      const buffer = this.ctx.createBuffer(1, bufferSize, sampleRate);
      const data = buffer.getChannelData(0);

      // Soft pink-ish filtered noise for gentle wind
      let b0 = 0, b1 = 0, b2 = 0;
      for (let i = 0; i < bufferSize; i++) {
        const white = Math.random() * 2 - 1;
        b0 = 0.997 * b0 + white * 0.029;
        b1 = 0.985 * b1 + white * 0.032;
        b2 = 0.950 * b2 + white * 0.048;
        data[i] = (b0 + b1 + b2 + white * 0.02) * 0.5;
      }

      const noise = this.ctx.createBufferSource();
      noise.buffer = buffer;
      noise.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 340;
      this.windFilter.Q.value = 1.6;

      // LFO modulates wind frequency gently
      const lfo = this.ctx.createOscillator();
      const lfoGain = this.ctx.createGain();
      lfo.frequency.value = 0.14;
      lfoGain.gain.value = 110;
      lfo.connect(lfoGain);
      lfoGain.connect(this.windFilter.frequency);
      lfo.start();

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.075;

      noise.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.musicGain);
      noise.start();
    }

    startMusicLoop() {
      if (this.musicTimer) clearInterval(this.musicTimer);
      this.musicTimer = setInterval(() => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const seq = this.melodies[this.mood] || this.melodies.menu;
        const freq = seq[this.noteIndex % seq.length];
        this.noteIndex++;
        this.playMusicBoxNote(freq, 0.055, 1.35);
        if (this.noteIndex % 4 === 1) {
          this.playMusicBoxNote(freq * 0.5, 0.03, 1.8);
        }
      }, 950);
    }

    playMusicBoxNote(freq, vol, dur) {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const overtone = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now);
      overtone.type = 'triangle';
      overtone.frequency.setValueAtTime(freq * 2, now);

      const overGain = this.ctx.createGain();
      overGain.gain.setValueAtTime(0.18, now);
      overtone.connect(overGain);
      overGain.connect(gain);
      osc.connect(gain);

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);

      gain.connect(this.musicGain);
      osc.start(now);
      overtone.start(now);
      osc.stop(now + dur + 0.05);
      overtone.stop(now + dur + 0.05);
    }

    playTone(freq, type, vol, dur, slideTo) {
      if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      }
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(vol, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + dur + 0.03);
    }

    playVoiceBlip(speakerId, expr = 'neutral') {
      if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
      const profiles = {
        mila: { base: 515, type: 'triangle', vol: 0.044, dur: 0.042, slide: 1.04 },
        alistair: { base: 225, type: 'triangle', vol: 0.052, dur: 0.056, slide: 0.96 },
        felix: { base: 720, type: 'sine', vol: 0.045, dur: 0.046, slide: 1.18 },
        kevin: { base: 425, type: 'triangle', vol: 0.044, dur: 0.042, slide: 1.06 },
        clara: { base: 345, type: 'sine', vol: 0.048, dur: 0.05, slide: 1.02 }
      };
      const p = profiles[speakerId] || profiles.mila;
      let exprMult = 1.0;
      if (expr === 'worried') exprMult = 0.91;
      else if (expr === 'surprised') exprMult = 1.13;
      else if (expr === 'smiling') exprMult = 1.06;
      else if (expr === 'determined') exprMult = 1.02;

      const jitter = 0.94 + Math.random() * 0.12;
      const freq = p.base * exprMult * jitter;
      this.playTone(freq, p.type, p.vol, p.dur, freq * p.slide);
    }

    playFootstep(onIce) {
      if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
      if (onIce) {
        this.playTone(900 + Math.random() * 250, 'triangle', 0.028, 0.07, 1350);
      } else {
        this.playTone(150 + Math.random() * 40, 'sine', 0.035, 0.06, 95);
      }
    }

    setSilverBellUnlocked(unlocked) {
      this.hasSilverBell = Boolean(unlocked);
      if (!this.hasSilverBell) {
        this.bellCount = 0;
      }
      this.updateBellTelemetry();
    }

    updateBellTelemetry() {
      const shell = document.getElementById('game-shell');
      if (!shell) return;
      const sfxVol = this.getEffectiveSfxVolume(0.85);
      shell.setAttribute('data-silver-bell', this.hasSilverBell ? 'true' : 'false');
      shell.setAttribute('data-bell-count', String(this.bellCount));
      shell.setAttribute('data-bell-vol', sfxVol.toFixed(2));
      shell.setAttribute('data-ach-sfx-count', String(this.achievementCount));
      shell.setAttribute('data-ach-sfx-vol', sfxVol.toFixed(2));
    }

    playSleighBell() {
      this.playPooledSfx(this.bellPool, 'bellPoolIdx', 'bellCount', 0.85);
    }

    playAchievementUnlock() {
      this.playPooledSfx(this.achievementPool, 'achievementPoolIdx', 'achievementCount', 0.85);
    }

    playJump() {
      if (this.hasSilverBell) {
        this.playSleighBell();
        return;
      }
      this.playTone(280, 'sine', 0.09, 0.16, 520);
    }

    playLand(onIce) {
      this.playTone(onIce ? 340 : 140, 'triangle', 0.07, 0.09, 80);
    }

    playCollect(kind) {
      if (kind === 'key') {
        this.playTone(659.25, 'sine', 0.12, 0.25);
        setTimeout(() => this.playTone(987.77, 'sine', 0.12, 0.32), 75);
        setTimeout(() => this.playTone(1318.5, 'sine', 0.1, 0.45), 150);
      } else {
        this.playTone(783.99, 'sine', 0.1, 0.2);
        setTimeout(() => this.playTone(1046.5, 'sine', 0.09, 0.28), 70);
      }
    }

    playLantern() {
      this.playTone(440, 'sine', 0.11, 0.35);
      setTimeout(() => this.playTone(554.37, 'sine', 0.11, 0.4), 90);
      setTimeout(() => this.playTone(659.25, 'triangle', 0.12, 0.55), 180);
    }

    playFelixMeow() {
      if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(620, now);
      osc.frequency.linearRampToValueAtTime(860, now + 0.12);
      osc.frequency.exponentialRampToValueAtTime(510, now + 0.36);
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.linearRampToValueAtTime(0.11, now + 0.05);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.38);
      osc.connect(gain);
      gain.connect(this.sfxGain);
      osc.start(now);
      osc.stop(now + 0.4);
      setTimeout(() => this.playTone(1318.5, 'sine', 0.06, 0.35), 120);
    }

    playCookie() {
      this.playTone(523.25, 'sine', 0.1, 0.22);
      setTimeout(() => this.playTone(659.25, 'sine', 0.1, 0.28), 80);
      setTimeout(() => this.playTone(783.99, 'sine', 0.09, 0.35), 160);
    }

    playClick() {
      this.playTone(640, 'triangle', 0.075, 0.055, 420);
    }

    playSaveChime() {
      this.playTone(783.99, 'triangle', 0.075, 0.07);
      setTimeout(() => this.playTone(1046.5, 'sine', 0.085, 0.16), 65);
    }

    playLetterChime() {
      this.playTone(587.33, 'triangle', 0.08, 0.09);
      setTimeout(() => this.playTone(880.0, 'sine', 0.085, 0.15), 60);
      setTimeout(() => this.playTone(1174.66, 'sine', 0.075, 0.24), 125);
    }

    playGearShift() {
      this.playTone(410, 'triangle', 0.075, 0.06, 590);
      setTimeout(() => this.playTone(540, 'sine', 0.05, 0.06), 35);
    }

    playDullClink() {
      this.playTone(185, 'triangle', 0.085, 0.08, 105);
      setTimeout(() => this.playTone(130, 'square', 0.04, 0.06, 95), 40);
    }

    playWarmMelt() {
      this.playTone(620, 'sine', 0.08, 0.16, 1180);
      setTimeout(() => this.playTone(987.77, 'sine', 0.075, 0.24), 85);
    }

    playStepLock() {
      this.playTone(659.25, 'sine', 0.095, 0.14);
      setTimeout(() => this.playTone(987.77, 'sine', 0.1, 0.22), 65);
    }

    playStepUndo() {
      this.playTone(440, 'triangle', 0.07, 0.08, 310);
    }

    playShadowBeatAlign() {
      this.playTone(1046.5, 'sine', 0.055, 0.18);
    }

    playPuzzleSolve() {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 'sine', 0.12, 0.45), idx * 95);
      });
    }

    playClockToll() {
      this.playTone(196, 'sine', 0.18, 2.2);
      this.playTone(392, 'triangle', 0.1, 1.8);
      this.playTone(587.33, 'sine', 0.06, 1.4);
    }

    playClockTick() {
      this.playTone(920, 'square', 0.065, 0.045, 540);
      setTimeout(() => this.playTone(460, 'triangle', 0.05, 0.06, 280), 40);
    }

    playStageClear() {
      [587.33, 783.99, 1046.5].forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 'triangle', 0.11, 0.32), idx * 80);
      });
    }

    playIceCrack() {
      this.playTone(1240, 'triangle', 0.08, 0.09, 420);
      setTimeout(() => this.playTone(760, 'sawtooth', 0.05, 0.12, 220), 45);
    }

    playSteamHiss() {
      if (!this.initialized || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const len = Math.floor(this.ctx.sampleRate * 0.28);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const flt = this.ctx.createBiquadFilter();
      flt.type = 'highpass';
      flt.frequency.value = 1400;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.08, now);
      g.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      src.connect(flt);
      flt.connect(g);
      g.connect(this.sfxGain);
      src.start(now);
    }

    playFirework() {
      this.playTone(340, 'sine', 0.06, 0.22, 1180);
      setTimeout(() => {
        this.playSteamHiss();
        [880, 1174.66, 1567.98].forEach((f, idx) => {
          setTimeout(() => this.playTone(f, 'sine', 0.075, 0.4), idx * 45);
        });
      }, 170);
    }

    playChill() {
      this.playTone(310, 'sawtooth', 0.06, 0.28, 180);
    }

    // Mischievous sneaky tiptoe blips as the Grinch hand creeps out!
    playGrinchCreep() {
      const notes = [329.63, 311.13, 293.66, 277.18]; // sneaky chromatic E4-Eb4-D4-C#4
      notes.forEach((f, idx) => {
        setTimeout(() => this.playTone(f, 'square', 0.055, 0.09, f * 0.94), idx * 140);
      });
    }

    // Cheeky retro "YOINK!" snatch + mischievous bassoon-style chuckle!
    playGrinchSnatch() {
      this.playTone(260, 'sawtooth', 0.09, 0.14, 980); // rubbery upward YOINK!
      setTimeout(() => this.playTone(196, 'square', 0.075, 0.11, 155), 140);
      setTimeout(() => this.playTone(174.61, 'square', 0.075, 0.11, 146.83), 260);
      setTimeout(() => this.playTone(233.08, 'triangle', 0.08, 0.14, 196), 380);
      setTimeout(() => this.playTone(164.81, 'sawtooth', 0.08, 0.24, 130.81), 510);
    }
  }

  global.CW = global.CW || {};
  global.CW.audio = new SoundEngine();
})(window);

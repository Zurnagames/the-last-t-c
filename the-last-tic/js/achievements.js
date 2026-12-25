(function (global) {
  'use strict';

  const STORAGE_KEY = 'the_last_tick_achievements_v1';

  // Helper to build crisp 16x16 pixel-art SVG badges without smoothing artifacts
  function buildPixelSvg(rects, className = 'ach-badge-svg') {
    const body = rects
      .map(([x, y, w, h, fill]) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}"/>`)
      .join('');
    return `<svg class="${className}" viewBox="0 0 16 16" shape-rendering="crispEdges" aria-hidden="true">${body}</svg>`;
  }

  // Dark silhouette padlock with crisp "?" icon for locked achievements (hides spoilers)
  const LOCKED_BADGE_SVG = buildPixelSvg([
    [5, 1, 6, 2, '#334155'],
    [4, 2, 2, 5, '#334155'],
    [10, 2, 2, 5, '#334155'],
    [6, 2, 4, 1, '#090e22'],
    [2, 6, 12, 9, '#070b18'],
    [3, 7, 10, 7, '#1e293b'],
    [4, 8, 8, 5, '#0f172a'],
    [6, 8, 4, 1, '#64748b'],
    [9, 9, 1, 2, '#64748b'],
    [7, 10, 2, 1, '#64748b'],
    [7, 12, 2, 1, '#64748b']
  ]);

  // Catalog of all 8 game & Easter Egg achievements
  const ACHIEVEMENTS = [
    {
      id: 'first_gear',
      titleKey: 'ach.first_gear.title',
      descKey: 'ach.first_gear.desc',
      badgeSvg: buildPixelSvg([
        [6, 1, 4, 2, '#b5630a'],
        [6, 13, 4, 2, '#b5630a'],
        [1, 6, 2, 4, '#b5630a'],
        [13, 6, 2, 4, '#b5630a'],
        [3, 3, 2, 2, '#d99b26'],
        [11, 3, 2, 2, '#d99b26'],
        [3, 11, 2, 2, '#d99b26'],
        [11, 11, 2, 2, '#d99b26'],
        [3, 4, 10, 8, '#d99b26'],
        [4, 3, 8, 10, '#ffd659'],
        [5, 4, 4, 2, '#fff5bf'],
        [6, 6, 4, 4, '#070b18']
      ])
    },
    {
      id: 'mean_one',
      titleKey: 'ach.mean_one.title',
      descKey: 'ach.mean_one.desc',
      badgeSvg: buildPixelSvg([
        [4, 1, 8, 2, '#a3e635'],
        [3, 3, 10, 9, '#65a30d'],
        [4, 3, 8, 8, '#84cc16'],
        [5, 5, 2, 2, '#ffd659'],
        [9, 5, 2, 2, '#ffd659'],
        [6, 6, 1, 1, '#070b18'],
        [10, 6, 1, 1, '#070b18'],
        [4, 8, 2, 2, '#365314'],
        [6, 9, 4, 1, '#070b18'],
        [10, 8, 2, 2, '#365314'],
        [11, 10, 4, 5, '#d63644'],
        [12, 9, 2, 1, '#ffd659'],
        [12, 11, 1, 2, '#fff5bf']
      ])
    },
    {
      id: 'lantern_keeper',
      titleKey: 'ach.lantern_keeper.title',
      descKey: 'ach.lantern_keeper.desc',
      badgeSvg: buildPixelSvg([
        [6, 0, 4, 2, '#ffd659'],
        [4, 2, 8, 2, '#334155'],
        [3, 3, 10, 1, '#e2e8f0'],
        [3, 4, 10, 8, '#070b18'],
        [4, 5, 8, 6, '#f59e0b'],
        [5, 6, 6, 4, '#ffd659'],
        [6, 7, 4, 2, '#fff5bf'],
        [4, 12, 8, 2, '#475569'],
        [6, 14, 4, 2, '#334155']
      ])
    },
    {
      id: 'true_friend',
      titleKey: 'ach.true_friend.title',
      descKey: 'ach.true_friend.desc',
      badgeSvg: buildPixelSvg([
        [6, 1, 4, 2, '#eef4ff'],
        [4, 3, 8, 3, '#0f766e'],
        [3, 5, 10, 2, '#5eead4'],
        [4, 7, 8, 5, '#fde4c8'],
        [5, 8, 2, 2, '#070b18'],
        [9, 8, 2, 2, '#070b18'],
        [3, 12, 10, 3, '#ffd659'],
        [12, 2, 3, 1, '#fff5bf'],
        [13, 1, 1, 3, '#fff5bf']
      ])
    },
    {
      id: 'sweet_warmth',
      titleKey: 'ach.sweet_warmth.title',
      descKey: 'ach.sweet_warmth.desc',
      badgeSvg: buildPixelSvg([
        [5, 1, 6, 5, '#b45309'],
        [6, 2, 4, 3, '#d97706'],
        [6, 3, 1, 1, '#fff5bf'],
        [9, 3, 1, 1, '#fff5bf'],
        [2, 6, 12, 3, '#c47832'],
        [5, 6, 6, 6, '#c47832'],
        [6, 7, 4, 1, '#d63644'],
        [7, 9, 2, 1, '#fff6dc'],
        [4, 11, 3, 4, '#9a561e'],
        [9, 11, 3, 4, '#9a561e']
      ])
    },
    {
      id: 'felix_detective',
      titleKey: 'ach.felix_detective.title',
      descKey: 'ach.felix_detective.desc',
      badgeSvg: buildPixelSvg([
        [3, 1, 2, 4, '#2f3b61'],
        [11, 1, 2, 4, '#2f3b61'],
        [2, 4, 12, 8, '#0f172a'],
        [3, 5, 10, 6, '#18203a'],
        [4, 6, 3, 2, '#ffd659'],
        [9, 6, 3, 2, '#ffd659'],
        [5, 6, 1, 2, '#fff5bf'],
        [10, 6, 1, 2, '#fff5bf'],
        [7, 9, 2, 1, '#f47b9f'],
        [3, 12, 10, 3, '#d63644'],
        [7, 12, 2, 3, '#ffd659']
      ])
    },
    {
      id: 'believe',
      titleKey: 'ach.believe.title',
      descKey: 'ach.believe.desc',
      badgeSvg: buildPixelSvg([
        [6, 1, 4, 2, '#ffd659'],
        [4, 3, 8, 2, '#64748b'],
        [3, 5, 10, 5, '#cbd5e1'],
        [4, 4, 8, 5, '#eef4ff'],
        [5, 5, 3, 2, '#ffffff'],
        [3, 10, 10, 1, '#94a3b8'],
        [7, 10, 2, 2, '#070b18'],
        [1, 12, 14, 3, '#d99b26'],
        [2, 13, 12, 1, '#fff5bf'],
        [1, 3, 2, 1, '#fff5bf'],
        [13, 4, 2, 1, '#fff5bf']
      ])
    },
    {
      id: 'last_tick_hero',
      titleKey: 'ach.last_tick_hero.title',
      descKey: 'ach.last_tick_hero.desc',
      badgeSvg: buildPixelSvg([
        [7, 0, 2, 3, '#fff5bf'],
        [5, 2, 6, 3, '#1e3a8a'],
        [3, 5, 10, 10, '#172554'],
        [4, 5, 8, 9, '#d99b26'],
        [5, 6, 6, 6, '#101a38'],
        [7, 6, 2, 4, '#ffd659'],
        [7, 9, 3, 1, '#d63644'],
        [6, 13, 4, 2, '#f59e0b']
      ])
    }
  ];

  class AchievementsManager {
    constructor() {
      this.unlockedIds = new Set();
      this.onChangeCallbacks = [];
      this.load();
    }

    load() {
      this.unlockedIds.clear();
      try {
        const raw = global.localStorage ? global.localStorage.getItem(STORAGE_KEY) : null;
        if (!raw) return;
        const parsed = JSON.parse(raw);
        const list = Array.isArray(parsed)
          ? parsed
          : (parsed && Array.isArray(parsed.unlocked) ? parsed.unlocked : []);
        const valid = new Set(ACHIEVEMENTS.map((a) => a.id));
        list.forEach((id) => {
          if (typeof id === 'string' && valid.has(id)) {
            this.unlockedIds.add(id);
          }
        });
      } catch (e) {
        // Ignore blocked storage contexts gracefully
      }
    }

    save() {
      try {
        if (!global.localStorage) return;
        global.localStorage.setItem(STORAGE_KEY, JSON.stringify(Array.from(this.unlockedIds)));
      } catch (e) {
        // Ignore storage quota / sandbox restrictions cleanly
      }
    }

    isUnlocked(id) {
      return this.unlockedIds.has(id);
    }

    getCount() {
      return {
        unlocked: this.unlockedIds.size,
        total: ACHIEVEMENTS.length
      };
    }

    onUnlock(cb) {
      if (typeof cb === 'function') this.onChangeCallbacks.push(cb);
    }

    unlock(id) {
      const def = ACHIEVEMENTS.find((a) => a.id === id);
      if (!def || this.unlockedIds.has(id)) return false;
      this.unlockedIds.add(id);
      this.save();
      if (global.CW && global.CW.audio && typeof global.CW.audio.playAchievementUnlock === 'function') {
        global.CW.audio.playAchievementUnlock();
      }
      this.showUnlockToast(def);
      this.renderPanel();
      this.onChangeCallbacks.forEach((cb) => cb(def));
      return true;
    }

    resetAll() {
      this.unlockedIds.clear();
      this.save();
      this.renderPanel();
    }

    unlockAll() {
      ACHIEVEMENTS.forEach((a) => this.unlockedIds.add(a.id));
      this.save();
      if (global.CW && global.CW.audio && typeof global.CW.audio.playAchievementUnlock === 'function') {
        global.CW.audio.playAchievementUnlock();
      }
      this.renderPanel();
    }

    renderPanel() {
      const grid = document.getElementById('achievements-grid');
      const counter = document.getElementById('achievements-counter');
      const i18n = global.CW && global.CW.i18n;
      const t = i18n ? i18n.t : (k) => k;
      const { unlocked, total } = this.getCount();

      if (counter) {
        counter.textContent = t('ach.progress', { n: unlocked, total });
      }
      if (!grid) return;

      grid.innerHTML = '';
      ACHIEVEMENTS.forEach((ach) => {
        const isOpen = this.isUnlocked(ach.id);
        const card = document.createElement('div');
        card.className = `ach-card ${isOpen ? 'is-unlocked' : 'is-locked'}`;
        card.setAttribute('data-unlocked', isOpen ? 'true' : 'false');

        const badgeWrap = document.createElement('div');
        badgeWrap.className = 'ach-badge-frame';
        badgeWrap.innerHTML = isOpen ? ach.badgeSvg : LOCKED_BADGE_SVG;

        const copy = document.createElement('div');
        copy.className = 'ach-card-copy';

        const title = document.createElement('strong');
        title.className = 'ach-card-title';
        title.textContent = isOpen ? t(ach.titleKey) : '???';

        const desc = document.createElement('p');
        desc.className = 'ach-card-desc';
        desc.textContent = isOpen ? t(ach.descKey) : '???';

        copy.appendChild(title);
        copy.appendChild(desc);
        card.appendChild(badgeWrap);
        card.appendChild(copy);
        grid.appendChild(card);
      });
    }

    showUnlockToast(def) {
      const container = document.getElementById('achievement-toast-container');
      if (!container) return;
      const i18n = global.CW && global.CW.i18n;
      const t = i18n ? i18n.t : (k) => k;

      const toast = document.createElement('div');
      toast.className = 'achievement-toast';

      const iconWrap = document.createElement('div');
      iconWrap.className = 'ach-badge-frame small';
      iconWrap.innerHTML = def.badgeSvg;

      const copy = document.createElement('div');
      copy.className = 'achievement-toast-copy';

      const kicker = document.createElement('span');
      kicker.className = 'ach-toast-kicker';
      kicker.textContent = t('ach.unlockedBanner');

      const title = document.createElement('strong');
      title.className = 'ach-toast-title';
      title.textContent = t(def.titleKey);

      const desc = document.createElement('span');
      desc.className = 'ach-toast-desc';
      desc.textContent = t(def.descKey);

      copy.appendChild(kicker);
      copy.appendChild(title);
      copy.appendChild(desc);
      toast.appendChild(iconWrap);
      toast.appendChild(copy);
      container.appendChild(toast);

      setTimeout(() => {
        toast.classList.add('fading');
        setTimeout(() => toast.remove(), 350);
      }, 4200);
    }
  }

  global.CW = global.CW || {};
  global.CW.achievements = new AchievementsManager();
})(window);

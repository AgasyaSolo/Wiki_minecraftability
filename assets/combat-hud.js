/* ==========================================================================
   INTELCORIA WIKI — WAVE 3 COMBAT CYBER-ANALYTICS HUD
   Modular script: assets/combat-hud.js
   1. Interactive Median 231.2 Spectrum Ruler (#chMedianRuler)
   2. Dual-Overlay 5-Axis Pentagon Radar Comparator (#chDualRadar)
   3. Animated Multi-Mode Tier List Deck (#chTierDeck)
   4. Interactive 3-Tier Armor Penetration & TTK Calculator (#chArmorCalc)
   ========================================================================== */

(function initIntelcoriaCombatHud() {
  'use strict';

  const MEDIAN_PBS = 231.2;
  const RULER_MIN = 208.0;
  const RULER_MAX = 256.0;

  const TAG_LABELS = {
    stun: 'Стан',
    silence: 'Сайленс',
    antiheal: 'Анти-хил',
    heal: 'Хил',
    mobility: 'Мобильность'
  };

  const RADAR_AXES = [
    { key: 'dmg', label: 'Урон / Raw' },
    { key: 'util', label: 'Утилити' },
    { key: 'mob', label: 'Мобильность' },
    { key: 'cc', label: 'Контроль / CC' },
    { key: 'surv', label: 'Выживаемость' }
  ];

  // Curated depth & difficulty indices grounded in real kit mechanics (slots, rhythm, mimicry, domains, desync)
  const DEPTH_SCORE = {
    sideros: 96, ruben: 95, glitch: 94, gojo: 92, baryon: 90,
    caster: 88, agasya: 86, avoidance: 85, gambler: 84, prion: 83,
    abilier: 82, bleach: 81, baron: 79, darker: 77, zipper: 76,
    freezer: 75, yuji: 72
  };

  const DIFFICULTY_SCORE = {
    sideros: 96, glitch: 94, ruben: 93, avoidance: 90, baryon: 88,
    bleach: 86, gojo: 84, gambler: 83, caster: 81, zipper: 80,
    abilier: 78, darker: 77, baron: 75, agasya: 73, prion: 72,
    freezer: 70, yuji: 68
  };

  const ARMOR_TIERS = {
    naked: { label: 'Без брони (0%)', armor: 0, toughness: 0, epf: 0 },
    diamond: { label: 'Алмаз (Prot IV)', armor: 20, toughness: 8, epf: 16 },
    netherite: { label: 'Незерит (Prot IV)', armor: 20, toughness: 12, epf: 16 }
  };

  /* ------------------------------------------------------------------------
     UTILITIES
     ------------------------------------------------------------------------ */
  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
  }

  function playSfx(name) {
    try {
      if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.play === 'function') {
        window.IntelcoriaSFX.play(name);
      }
    } catch (_) {}
  }

  function getKits() {
    if (typeof KITS !== 'undefined' && Array.isArray(KITS)) return KITS;
    if (Array.isArray(window.KITS)) return window.KITS;
    return [];
  }

  function findKit(tag) {
    const kits = getKits();
    return kits.find((k) => k.tag === tag) || kits[0] || null;
  }

  function jumpToHero(tag) {
    if (!tag) return;
    playSfx('click');
    if (typeof window.goView === 'function') window.goView('kits');
    if (typeof window.selectKit === 'function') window.selectKit(tag);
  }

  function triggerHeroReel(tag) {
    if (!tag) return;
    playSfx('click');
    if (typeof window.openHeroReel === 'function') {
      window.openHeroReel(tag);
      return;
    }
    if (typeof window.showLoreToast === 'function') {
      window.showLoreToast('Reel 10с скоро загрузится для ' + tag);
    }
  }

  function getMaxCalcDmg(k) {
    if (!k || !Array.isArray(k.calc) || !k.calc.length) return 8.0;
    return Math.max(...k.calc.map((c) => Number(c.dmg) || 0));
  }

  function getBurstScore(k) {
    const maxDmg = getMaxCalcDmg(k);
    const hasPlasma = (k.calc || []).some((c) => c.tier === 'plasma');
    const hasTrue = (k.calc || []).some((c) => c.tier === 'true');
    const rawNorm = ((Number(k.raw) || 180) - 150) / 80;
    return Number((maxDmg * 4.1 + rawNorm * 18 + (hasPlasma ? 7 : 0) + (hasTrue ? 5 : 0)).toFixed(1));
  }

  function computeRadarStats(k) {
    if (!k) return { dmg: 50, util: 50, mob: 50, cc: 50, surv: 50 };
    const tags = Array.isArray(k.tags) ? k.tags : [];
    const role = String(k.role || '');
    const note = String(k.note || '').toLowerCase();
    const maxDmg = getMaxCalcDmg(k);

    // 1. Damage / Raw (0..100)
    const dmg = clamp(
      Math.round(((Number(k.raw) || 180) - 135) / 98 * 76 + (maxDmg / 22) * 24),
      28, 99
    );

    // 2. Utility (0..100)
    const util = clamp(
      Math.round(((Number(k.util) || 20) / 76) * 80 + tags.length * 4.5),
      24, 98
    );

    // 3. Mobility (0..100)
    let mob = 38;
    if (tags.includes('mobility')) mob += 32;
    if (role === 'assassin') mob += 18;
    if (role === 'bruiser') mob += 6;
    if (k.tag === 'avoidance' || k.tag === 'zipper') mob += 10;
    if (k.tag === 'glitch' || k.tag === 'ruben' || k.tag === 'darker') mob += 7;
    if (note.includes('рывок') || note.includes('телепорт') || note.includes('блинк')) mob += 6;
    mob = clamp(Math.round(mob), 26, 98);

    // 4. Control / CC (0..100)
    let cc = 30;
    if (tags.includes('stun')) cc += 24;
    if (tags.includes('silence')) cc += 24;
    if (tags.includes('antiheal')) cc += 14;
    if (role === 'control') cc += 15;
    if (k.tag === 'abilier' || k.tag === 'sideros' || k.tag === 'baryon') cc += 7;
    cc = clamp(Math.round(cc), 24, 98);

    // 5. Survivability (0..100)
    let surv = 36;
    if (tags.includes('heal')) surv += 26;
    if (role === 'sustain') surv += 22;
    if (role === 'bruiser') surv += 14;
    if (k.tag === 'gojo' || k.tag === 'agasya' || k.tag === 'baron' || k.tag === 'prion') surv += 10;
    if (k.tag === 'sideros' || k.tag === 'caster' || k.tag === 'bleach') surv += 8;
    if (note.includes('щит') || note.includes('неуязв') || note.includes('хил')) surv += 6;
    surv = clamp(Math.round(surv), 28, 98);

    return { dmg, util, mob, cc, surv };
  }

  function formatDiff(diffStr, total) {
    if (diffStr) return String(diffStr);
    const pct = ((total - MEDIAN_PBS) / MEDIAN_PBS) * 100;
    return (pct >= 0 ? '+' : '') + pct.toFixed(1) + '%';
  }

  /* ========================================================================
     1. INTERACTIVE MEDIAN 231.2 SPECTRUM RULER (#chMedianRuler)
     ======================================================================== */
  let activeRulerTag = 'ruben';

  function rulerPercent(val) {
    return clamp(((val - RULER_MIN) / (RULER_MAX - RULER_MIN)) * 100, 1.5, 98.5);
  }

  function buildRulerModule(kits) {
    const sorted = [...kits].sort((a, b) => a.total - b.total);
    const medianPct = rulerPercent(MEDIAN_PBS);
    const outerLeft = rulerPercent(MEDIAN_PBS * 0.90);
    const outerRight = 100 - rulerPercent(MEDIAN_PBS * 1.10);
    const sweetLeft = rulerPercent(MEDIAN_PBS * 0.95);
    const sweetRight = 100 - rulerPercent(MEDIAN_PBS * 1.05);

    // Assign vertical stagger lanes so close PBS values never overlap
    const laneHeights = [24, 68, 114];
    const laneLastPct = [-99, -99, -99];
    const pinned = sorted.map((k) => {
      const pct = rulerPercent(k.total);
      let chosenLane = 0;
      let bestGap = -1;
      for (let lane = 0; lane < laneHeights.length; lane++) {
        const gap = pct - laneLastPct[lane];
        if (gap >= 5.8) {
          chosenLane = lane;
          bestGap = gap;
          break;
        }
        if (gap > bestGap) {
          bestGap = gap;
          chosenLane = lane;
        }
      }
      laneLastPct[chosenLane] = pct;
      return { k, pct, stemH: laneHeights[chosenLane] };
    });

    const ticks = [];
    for (let v = 210; v <= 255; v += 5) {
      const p = rulerPercent(v);
      const isMajor = v % 10 === 0;
      ticks.push(`
        <div class="ch-tick ${isMajor ? 'is-major' : ''}" style="left:${p.toFixed(2)}%">
          <span class="ch-tick-mark"></span>
          <span class="ch-tick-lbl">${v}</span>
        </div>
      `);
    }

    const pinsHtml = pinned.map(({ k, pct, stemH }) => {
      const isMedian = k.tag === 'ruben';
      const isActive = k.tag === activeRulerTag;
      return `
        <button
          type="button"
          class="ch-pin ${isMedian ? 'is-median' : ''} ${isActive ? 'is-active' : ''}"
          data-ch-pin="${escHtml(k.tag)}"
          style="left:${pct.toFixed(2)}%;--hc:${escHtml(k.color || '#38bdf8')}"
          aria-label="${escHtml(k.name)} — ${k.total} PBS (${escHtml(k.diff)})"
        >
          <span class="ch-pin-head">
            <span class="ch-pin-tag">${escHtml(k.name)} · ${Number(k.total).toFixed(1)}</span>
            <img src="${escHtml(k.img || '')}" alt="${escHtml(k.name)}" loading="lazy">
          </span>
          <span class="ch-pin-stem" style="height:${stemH}px"></span>
          <span class="ch-pin-dot"></span>
        </button>
      `;
    }).join('');

    return `
      <section class="ch-panel" id="chMedianRuler">
        <div class="ch-panel-head">
          <div>
            <div class="ch-kicker">MODULE 01 // SPECTRUM TELEMETRY</div>
            <h3 class="ch-panel-title">Спектр медианы 231.2 PBS — все 17 чемпионов</h3>
            <p class="ch-panel-desc">Наведите или нажмите на любой маркер чемпиона, чтобы открыть телеметрию PBS, разбор штрафов и быстрый запуск досье / Reel.</p>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="ch-btn ch-btn-gold" data-ch-focus="ruben">★ Медиана: Рубен (231.2)</button>
            <button type="button" class="ch-btn" data-ch-focus="avoidance">▲ Пик: Avoidance (252.2)</button>
          </div>
        </div>

        <div class="ch-ruler-stage">
          <div class="ch-ruler-inner">
            <div class="ch-ruler-band-outer" style="left:${outerLeft.toFixed(2)}%;right:${outerRight.toFixed(2)}%"></div>
            <div class="ch-ruler-band-sweet" style="left:${sweetLeft.toFixed(2)}%;right:${sweetRight.toFixed(2)}%"></div>
            <div class="ch-median-axis" style="left:${medianPct.toFixed(2)}%">
              <span class="ch-median-flag">231.2 MEDIAN (0.0% — RUBEN)</span>
            </div>
            <div class="ch-ruler-rail"></div>
            <div class="ch-ruler-ticks">${ticks.join('')}</div>
            ${pinsHtml}
          </div>
        </div>

        <div class="ch-telemetry-card" id="chTelemetryCard"></div>
      </section>
    `;
  }

  function renderTelemetryCard(tag, animate) {
    const card = document.getElementById('chTelemetryCard');
    const k = findKit(tag);
    if (!card || !k) return;

    activeRulerTag = k.tag;
    document.querySelectorAll('#chMedianRuler .ch-pin').forEach((p) => {
      p.classList.toggle('is-active', p.getAttribute('data-ch-pin') === k.tag);
    });

    card.style.setProperty('--hc', k.color || '#38bdf8');
    card.style.setProperty('--hc2', k.color2 || '#818cf8');

    const diffStr = formatDiff(k.diff, k.total);
    const diffClass = diffStr === '0.0%' ? 'is-zero' : (diffStr.startsWith('+') ? 'is-pos' : 'is-neg');
    const tagsHtml = (k.tags || []).map((t) => `<span class="ch-tag-badge">${escHtml(TAG_LABELS[t] || t)}</span>`).join('');
    const penReasonObj = k.penalty_reasons || {};
    const penReasonText = Object.values(penReasonObj).join(' • ');

    card.innerHTML = `
      <div class="ch-tele-avatar">
        <img src="${escHtml(k.img || '')}" alt="${escHtml(k.name)}">
        <span class="ch-tele-tier">TIER ${escHtml(k.tier || 'A')}</span>
      </div>

      <div class="ch-tele-body">
        <div class="ch-tele-top">
          <span class="ch-tele-name">${escHtml(k.name)}</span>
          <span class="ch-tele-role">${escHtml(k.roleLabel || k.role || '')}</span>
          <span class="ch-tele-diff ${diffClass}">${escHtml(diffStr)} от медианы</span>
        </div>
        <div class="ch-tele-stats">
          <span class="ch-stat-chip">Total PBS: <b>${Number(k.total).toFixed(1)}</b></span>
          <span class="ch-stat-chip">Raw: <b>${Number(k.raw).toFixed(1)}</b></span>
          <span class="ch-stat-chip">Util: <b>${Number(k.util).toFixed(1)}</b></span>
          <span class="ch-stat-chip is-pen" title="${escHtml(penReasonText || 'Без штрафов')}">Penalty: <b>${Number(k.penalty || 0).toFixed(1)}</b></span>
          <span class="ch-stat-chip">Слоты: <b>${escHtml(k.slots || 5)}</b></span>
        </div>
        <div class="ch-tele-tags">
          ${tagsHtml}
          ${penReasonText ? `<span class="ch-tag-badge" style="border-color:rgba(251,113,133,0.35);color:#fda4af;">⚠ ${escHtml(penReasonText)}</span>` : ''}
        </div>
      </div>

      <div class="ch-tele-actions">
        <button type="button" class="ch-btn ch-btn-primary" data-ch-open-hero="${escHtml(k.tag)}">Открыть досье</button>
        <button type="button" class="ch-btn ch-btn-gold" data-ch-open-reel="${escHtml(k.tag)}">▶ Reel 10с</button>
        <button type="button" class="ch-btn" data-ch-send-radar="${escHtml(k.tag)}">⚔ В 5-осевой радар</button>
      </div>
    `;

    if (animate && window.gsap) {
      window.gsap.fromTo(card, { opacity: 0.65, y: 6 }, { opacity: 1, y: 0, duration: 0.28, ease: 'power2.out' });
    }
  }

  /* ========================================================================
     2. DUAL-OVERLAY 5-AXIS PENTAGON RADAR COMPARATOR (#chDualRadar)
     ======================================================================== */
  let radarTagA = 'sideros';
  let radarTagB = 'ruben';
  const radarTweenState = {
    a0: 75, a1: 85, a2: 60, a3: 85, a4: 80,
    b0: 85, b1: 55, b2: 78, b3: 50, b4: 60
  };

  function polarPoint(cx, cy, radius, axisIdx) {
    const angle = (-Math.PI / 2) + (axisIdx * (2 * Math.PI / 5));
    return [cx + Math.cos(angle) * radius, cy + Math.sin(angle) * radius];
  }

  function pointsStr(vals, cx, cy, maxR) {
    return vals.map((v, i) => {
      const [x, y] = polarPoint(cx, cy, (clamp(v, 5, 100) / 100) * maxR, i);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  }

  function buildRadarModule(kits) {
    const opts = kits.map((k) => `<option value="${escHtml(k.tag)}">${escHtml(k.name)} (${Number(k.total).toFixed(1)} PBS)</option>`).join('');
    const cx = 210;
    const cy = 192;
    const maxR = 132;

    const rings = [20, 40, 60, 80, 100].map((pct) => {
      const pts = [0, 1, 2, 3, 4].map((i) => {
        const [x, y] = polarPoint(cx, cy, (pct / 100) * maxR, i);
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      }).join(' ');
      return `<polygon class="ch-radar-ring ${pct === 100 ? 'is-outer' : ''}" points="${pts}" />`;
    }).join('');

    const spokes = [0, 1, 2, 3, 4].map((i) => {
      const [x, y] = polarPoint(cx, cy, maxR, i);
      return `<line class="ch-radar-spoke" x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" />`;
    }).join('');

    const labelAnchors = [
      { dx: 0, dy: -22, anchor: 'middle' },
      { dx: 16, dy: -4, anchor: 'start' },
      { dx: 12, dy: 18, anchor: 'start' },
      { dx: -12, dy: 18, anchor: 'end' },
      { dx: -16, dy: -4, anchor: 'end' }
    ];

    const axisLabels = RADAR_AXES.map((ax, i) => {
      const [x, y] = polarPoint(cx, cy, maxR + 10, i);
      const cfg = labelAnchors[i];
      return `
        <text class="ch-radar-axis-lbl" x="${(x + cfg.dx).toFixed(1)}" y="${(y + cfg.dy).toFixed(1)}" text-anchor="${cfg.anchor}">${escHtml(ax.label)}</text>
        <text class="ch-radar-axis-sub" id="chRadarAxisVal${i}" x="${(x + cfg.dx).toFixed(1)}" y="${(y + cfg.dy + 13).toFixed(1)}" text-anchor="${cfg.anchor}">— / —</text>
      `;
    }).join('');

    return `
      <section class="ch-panel" id="chDualRadar">
        <div class="ch-panel-head">
          <div>
            <div class="ch-kicker">MODULE 02 // PENTAGON VECTOR OVERLAY</div>
            <h3 class="ch-panel-title">5-осевой радар сравнения чемпионов</h3>
            <p class="ch-panel-desc">Наложение полигонов двух героев по 5 боевым осям с GSAP-морфингом и дельта-телеметрией.</p>
          </div>
        </div>

        <div class="ch-radar-controls">
          <div class="ch-hero-pick" id="chPickBoxA">
            <img class="ch-hero-pick-ava" id="chRadarAvaA" src="" alt="Hero A">
            <div class="ch-hero-pick-meta">
              <span class="ch-hero-pick-lbl">HERO A // PRIMARY VECTOR</span>
              <select class="ch-select" id="chRadarSelA" aria-label="Выбрать Героя A">${opts}</select>
            </div>
          </div>

          <div class="ch-radar-mid-btns">
            <button type="button" class="ch-btn" id="chRadarSwapBtn" title="Поменять местами">⇄ Swap</button>
            <button type="button" class="ch-btn ch-btn-primary" id="chRadarRandBtn">🎲 Случайная пара</button>
          </div>

          <div class="ch-hero-pick" id="chPickBoxB">
            <img class="ch-hero-pick-ava" id="chRadarAvaB" src="" alt="Hero B">
            <div class="ch-hero-pick-meta">
              <span class="ch-hero-pick-lbl">HERO B // COMPARISON VECTOR</span>
              <select class="ch-select" id="chRadarSelB" aria-label="Выбрать Героя B">${opts}</select>
            </div>
          </div>
        </div>

        <div class="ch-radar-grid">
          <div class="ch-radar-svg-wrap">
            <svg class="ch-radar-svg" viewBox="0 0 420 385" role="img" aria-label="5-осевой радар сравнения героев">
              ${rings}
              ${spokes}
              <polygon id="chRadarPolyB" class="ch-radar-poly-b" points="210,192 210,192 210,192 210,192 210,192" />
              <polygon id="chRadarPolyA" class="ch-radar-poly-a" points="210,192 210,192 210,192 210,192 210,192" />
              <g id="chRadarDotsA"></g>
              <g id="chRadarDotsB"></g>
              ${axisLabels}
            </svg>
            <div class="ch-radar-legend" id="chRadarLegend"></div>
          </div>

          <div class="ch-delta-list" id="chRadarDeltas"></div>
        </div>
      </section>
    `;
  }

  function applyRadarPolygons(colorA, colorB) {
    const cx = 210;
    const cy = 192;
    const maxR = 132;
    const valsA = [radarTweenState.a0, radarTweenState.a1, radarTweenState.a2, radarTweenState.a3, radarTweenState.a4];
    const valsB = [radarTweenState.b0, radarTweenState.b1, radarTweenState.b2, radarTweenState.b3, radarTweenState.b4];

    const polyA = document.getElementById('chRadarPolyA');
    const polyB = document.getElementById('chRadarPolyB');
    if (polyA) {
      polyA.setAttribute('points', pointsStr(valsA, cx, cy, maxR));
      polyA.style.fill = colorA;
      polyA.style.stroke = colorA;
      polyA.style.setProperty('--ca', colorA);
    }
    if (polyB) {
      polyB.setAttribute('points', pointsStr(valsB, cx, cy, maxR));
      polyB.style.fill = colorB;
      polyB.style.stroke = colorB;
      polyB.style.setProperty('--cb', colorB);
    }

    const dotsA = document.getElementById('chRadarDotsA');
    const dotsB = document.getElementById('chRadarDotsB');
    if (dotsA) {
      dotsA.innerHTML = valsA.map((v, i) => {
        const [x, y] = polarPoint(cx, cy, (clamp(v, 5, 100) / 100) * maxR, i);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.2" fill="${escHtml(colorA)}" stroke="#070912" stroke-width="1.5" />`;
      }).join('');
    }
    if (dotsB) {
      dotsB.innerHTML = valsB.map((v, i) => {
        const [x, y] = polarPoint(cx, cy, (clamp(v, 5, 100) / 100) * maxR, i);
        return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="3.8" fill="${escHtml(colorB)}" stroke="#070912" stroke-width="1.5" />`;
      }).join('');
    }
  }

  function updateRadar(tagA, tagB, animate) {
    const kA = findKit(tagA);
    const kB = findKit(tagB);
    if (!kA || !kB) return;

    radarTagA = kA.tag;
    radarTagB = kB.tag;

    const selA = document.getElementById('chRadarSelA');
    const selB = document.getElementById('chRadarSelB');
    if (selA) selA.value = kA.tag;
    if (selB) selB.value = kB.tag;

    const colorA = kA.color || '#ef4444';
    const colorB = (kB.color && kB.color.toLowerCase() !== colorA.toLowerCase()) ? kB.color : '#22d3ee';

    const avaA = document.getElementById('chRadarAvaA');
    const avaB = document.getElementById('chRadarAvaB');
    const boxA = document.getElementById('chPickBoxA');
    const boxB = document.getElementById('chPickBoxB');
    if (avaA) { avaA.src = kA.img || ''; avaA.alt = kA.name; }
    if (avaB) { avaB.src = kB.img || ''; avaB.alt = kB.name; }
    if (boxA) boxA.style.setProperty('--pc', colorA);
    if (boxB) boxB.style.setProperty('--pc', colorB);

    const sA = computeRadarStats(kA);
    const sB = computeRadarStats(kB);
    const target = {
      a0: sA.dmg, a1: sA.util, a2: sA.mob, a3: sA.cc, a4: sA.surv,
      b0: sB.dmg, b1: sB.util, b2: sB.mob, b3: sB.cc, b4: sB.surv
    };

    if (animate && window.gsap) {
      window.gsap.killTweensOf(radarTweenState);
      window.gsap.to(radarTweenState, {
        ...target,
        duration: 0.56,
        ease: 'power3.out',
        onUpdate: () => applyRadarPolygons(colorA, colorB)
      });
    } else {
      Object.assign(radarTweenState, target);
      applyRadarPolygons(colorA, colorB);
    }

    RADAR_AXES.forEach((ax, i) => {
      const el = document.getElementById('chRadarAxisVal' + i);
      if (el) el.textContent = `${sA[ax.key]} / ${sB[ax.key]}`;
    });

    const legend = document.getElementById('chRadarLegend');
    if (legend) {
      legend.innerHTML = `
        <span class="ch-legend-item">
          <span class="ch-legend-swatch" style="background:${escHtml(colorA)}"></span>
          <strong>${escHtml(kA.name)}</strong> (${Number(kA.total).toFixed(1)} PBS)
        </span>
        <span class="ch-legend-item">
          <span class="ch-legend-swatch" style="background:${escHtml(colorB)};border:1px dashed #fff"></span>
          <strong>${escHtml(kB.name)}</strong> (${Number(kB.total).toFixed(1)} PBS)
        </span>
      `;
    }

    const deltasEl = document.getElementById('chRadarDeltas');
    if (deltasEl) {
      const rows = [
        { label: 'Total PBS', vA: Number(kA.total), vB: Number(kB.total), max: 260, unit: '' },
        { label: 'Raw Power', vA: Number(kA.raw), vB: Number(kB.raw), max: 240, unit: '' },
        { label: 'Utility Budget', vA: Number(kA.util), vB: Number(kB.util), max: 80, unit: '' },
        ...RADAR_AXES.slice(2).map((ax) => ({
          label: ax.label,
          vA: sA[ax.key],
          vB: sB[ax.key],
          max: 100,
          unit: ''
        }))
      ];

      const pbsDelta = Number(kA.total) - Number(kB.total);
      const rawDelta = Number(kA.raw) - Number(kB.raw);
      const utilDelta = Number(kA.util) - Number(kB.util);

      deltasEl.innerHTML = rows.map((r) => {
        const diff = r.vA - r.vB;
        const sign = diff > 0 ? '+' : '';
        const cls = Math.abs(diff) < 0.05 ? '' : (diff > 0 ? 'is-a' : 'is-b');
        const pA = clamp((r.vA / r.max) * 100, 4, 100);
        const pB = clamp((r.vB / r.max) * 100, 4, 100);
        return `
          <div class="ch-delta-row">
            <div class="ch-delta-top">
              <span class="ch-delta-label">${escHtml(r.label)}</span>
              <span class="ch-delta-vals">
                <span style="color:${escHtml(colorA)}">${r.vA.toFixed(r.max > 100 ? 1 : 0)}</span>
                <span style="color:var(--ch-ink-muted)">vs</span>
                <span style="color:${escHtml(colorB)}">${r.vB.toFixed(r.max > 100 ? 1 : 0)}</span>
                <span class="ch-delta-badge ${cls}">${sign}${diff.toFixed(r.max > 100 ? 1 : 0)}</span>
              </span>
            </div>
            <div class="ch-delta-bars">
              <div class="ch-bar-track"><div class="ch-bar-fill" style="width:${pA.toFixed(1)}%;background:${escHtml(colorA)}"></div></div>
              <div class="ch-bar-track"><div class="ch-bar-fill" style="width:${pB.toFixed(1)}%;background:${escHtml(colorB)}"></div></div>
            </div>
          </div>
        `;
      }).join('') + `
        <div class="ch-delta-summary">
          <strong>Сводка матчапа:</strong> ${escHtml(kA.name)} имеет
          <strong>${pbsDelta >= 0 ? '+' : ''}${pbsDelta.toFixed(1)} PBS</strong>,
          <strong>${rawDelta >= 0 ? '+' : ''}${rawDelta.toFixed(1)} Raw</strong> и
          <strong>${utilDelta >= 0 ? '+' : ''}${utilDelta.toFixed(1)} Util</strong> относительно ${escHtml(kB.name)}.
        </div>
      `;
    }
  }

  /* ========================================================================
     3. ANIMATED MULTI-MODE TIER LIST DECK (#chTierDeck)
     ======================================================================== */
  let activeTierMode = 'pbs';

  const TIER_MODES = {
    pbs: {
      label: 'PBS Баланс',
      note: 'Все 17 чемпионов официально откалиброваны в глобальный Tier A (±8.0% от медианы 231.2). Ниже — детальное расслоение внутри балансного коридора.',
      score: (k) => Number(k.total) || 0,
      format: (k) => `${Number(k.total).toFixed(1)} · ${formatDiff(k.diff, k.total)}`,
      bucket: (val) => (val >= 245 ? 'S' : val >= 231 ? 'A' : val >= 220 ? 'B' : 'C'),
      sub: { S: '≥ 245 PBS', A: '231–244.9', B: '220–230.9', C: '< 220 PBS' }
    },
    depth: {
      label: 'Глубина механик',
      note: 'Оценка синергий, уникальных ресурсов (ритм, мимикрия, домены, десинк, стойки) и вариативности ротаций.',
      score: (k) => DEPTH_SCORE[k.tag] || 78,
      format: (k) => `${DEPTH_SCORE[k.tag] || 78}/100 · ${k.slots || 5} сл.`,
      bucket: (val) => (val >= 90 ? 'S' : val >= 83 ? 'A' : val >= 77 ? 'B' : 'C'),
      sub: { S: 'Архитектор', A: 'Глубокий', B: 'Тактик', C: 'Прямой' }
    },
    difficulty: {
      label: 'Сложность',
      note: 'Порог мастерства: тайминги ритма, окна парирования, позиционирование и цена ошибки в 1v1.',
      score: (k) => DIFFICULTY_SCORE[k.tag] || 75,
      format: (k) => `Сложн. ${DIFFICULTY_SCORE[k.tag] || 75}/100`,
      bucket: (val) => (val >= 90 ? 'S' : val >= 82 ? 'A' : val >= 74 ? 'B' : 'C'),
      sub: { S: 'Мастер', A: 'Высокая', B: 'Средняя', C: 'Доступная' }
    },
    burst: {
      label: 'Бёрст-потенциал',
      note: 'Пиковый урон сигнатурного нюка / комбо из расчётной таблицы calc с учётом пробития и Raw.',
      score: (k) => getBurstScore(k),
      format: (k) => `Пик ${getMaxCalcDmg(k).toFixed(1)} HP`,
      bucket: (val) => (val >= 72 ? 'S' : val >= 58 ? 'A' : val >= 48 ? 'B' : 'C'),
      sub: { S: 'Ваншот-риск', A: 'Высокий', B: 'Стабильный', C: 'Темпо / DoT' }
    }
  };

  function buildTierDeckModule() {
    const pills = Object.entries(TIER_MODES).map(([key, cfg]) => `
      <button type="button" class="ch-mode-pill ${key === activeTierMode ? 'is-active' : ''}" data-ch-tier-mode="${key}">${escHtml(cfg.label)}</button>
    `).join('');

    return `
      <section class="ch-panel" id="chTierDeck">
        <div class="ch-panel-head">
          <div>
            <div class="ch-kicker">MODULE 03 // MULTI-AXIS TIER MATRIX</div>
            <h3 class="ch-panel-title">Интерактивный тир-лист (4 режима аналитики)</h3>
            <p class="ch-panel-desc">Переключайте критерии ранжирования. Наведение раскрывает телеметрию, клик открывает досье чемпиона.</p>
          </div>
          <div class="ch-mode-pills" id="chTierModePills">${pills}</div>
        </div>

        <p class="ch-tier-note" id="chTierNote"></p>
        <div class="ch-tier-rows" id="chTierRows"></div>
      </section>
    `;
  }

  let tooltipEl = null;

  function ensureTooltip() {
    if (tooltipEl) return tooltipEl;
    tooltipEl = document.createElement('div');
    tooltipEl.className = 'ch-tier-tooltip';
    tooltipEl.id = 'chTierTooltip';
    document.body.appendChild(tooltipEl);
    return tooltipEl;
  }

  function showChipTooltip(k, ev) {
    const tip = ensureTooltip();
    const maxDmg = getMaxCalcDmg(k);
    tip.innerHTML = `
      <strong>${escHtml(k.name)}</strong> — ${escHtml(k.roleLabel || k.role || '')}
      <div class="ch-tt-meta">PBS ${Number(k.total).toFixed(1)} (${escHtml(formatDiff(k.diff, k.total))}) · Raw ${Number(k.raw).toFixed(1)} · Util ${Number(k.util).toFixed(1)} · Пик ${maxDmg.toFixed(1)} HP</div>
      <div>${escHtml((k.note || '').slice(0, 145))}${(k.note || '').length > 145 ? '…' : ''}</div>
    `;
    positionTooltip(ev);
    tip.classList.add('is-visible');
  }

  function positionTooltip(ev) {
    if (!tooltipEl) return;
    const pad = 14;
    const w = tooltipEl.offsetWidth || 260;
    const h = tooltipEl.offsetHeight || 96;
    let x = ev.clientX + pad;
    let y = ev.clientY + pad;
    if (x + w > window.innerWidth - 10) x = ev.clientX - w - pad;
    if (y + h > window.innerHeight - 10) y = ev.clientY - h - pad;
    tooltipEl.style.left = Math.max(8, x) + 'px';
    tooltipEl.style.top = Math.max(8, y) + 'px';
  }

  function hideChipTooltip() {
    if (tooltipEl) tooltipEl.classList.remove('is-visible');
  }

  function renderTierDeck(modeKey, animate) {
    const cfg = TIER_MODES[modeKey] || TIER_MODES.pbs;
    activeTierMode = modeKey;

    document.querySelectorAll('#chTierModePills .ch-mode-pill').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-ch-tier-mode') === modeKey);
    });

    const noteEl = document.getElementById('chTierNote');
    if (noteEl) noteEl.textContent = cfg.note;

    const buckets = { S: [], A: [], B: [], C: [] };
    getKits().forEach((k) => {
      const sc = cfg.score(k);
      const b = cfg.bucket(sc);
      buckets[b].push({ k, sc });
    });

    ['S', 'A', 'B', 'C'].forEach((t) => buckets[t].sort((a, b) => b.sc - a.sc));

    const rowsEl = document.getElementById('chTierRows');
    if (!rowsEl) return;

    rowsEl.innerHTML = ['S', 'A', 'B', 'C'].map((tier) => {
      const items = buckets[tier];
      const chips = items.map(({ k }) => `
        <button
          type="button"
          class="ch-tier-chip"
          data-ch-tier-hero="${escHtml(k.tag)}"
          style="--hc:${escHtml(k.color || '#38bdf8')}"
        >
          <img src="${escHtml(k.img || '')}" alt="${escHtml(k.name)}" loading="lazy">
          <span class="ch-tier-chip-info">
            <span class="ch-tier-chip-name">${escHtml(k.name)}</span>
            <span class="ch-tier-chip-metric">${escHtml(cfg.format(k))}</span>
          </span>
        </button>
      `).join('');

      return `
        <div class="ch-tier-row" data-tier="${tier}">
          <div class="ch-tier-badge">
            <span class="ch-tier-letter">${tier}</span>
            <span class="ch-tier-sub">${escHtml(cfg.sub[tier])}</span>
          </div>
          <div class="ch-tier-chips">${chips || '<span style="color:var(--ch-ink-muted);font-size:0.78rem;">—</span>'}</div>
        </div>
      `;
    }).join('');

    rowsEl.querySelectorAll('.ch-tier-chip').forEach((chip) => {
      const tag = chip.getAttribute('data-ch-tier-hero');
      const k = findKit(tag);
      chip.addEventListener('click', () => jumpToHero(tag));
      chip.addEventListener('mouseenter', (ev) => k && showChipTooltip(k, ev));
      chip.addEventListener('mousemove', positionTooltip);
      chip.addEventListener('mouseleave', hideChipTooltip);
    });

    if (animate && window.gsap) {
      const chips = rowsEl.querySelectorAll('.ch-tier-chip');
      window.gsap.fromTo(
        chips,
        { opacity: 0, y: 12, scale: 0.92 },
        { opacity: 1, y: 0, scale: 1, duration: 0.36, stagger: 0.025, ease: 'power2.out', clearProps: 'transform' }
      );
    }
  }

  /* ========================================================================
     4. INTERACTIVE 3-TIER ARMOR PENETRATION & TTK CALCULATOR (#chArmorCalc)
     ======================================================================== */
  const armorState = {
    heroTag: 'sideros',
    skillIdx: 0,
    armorKey: 'netherite',
    targetHp: 20,
    dmgType: 'sideros_plasma',
    meltPct: 65,
    antiheal: false
  };

  function getBestSkillIdx(k) {
    if (!k || !Array.isArray(k.calc) || !k.calc.length) return 0;
    let best = 0;
    let bestDmg = -1;
    k.calc.forEach((c, idx) => {
      if ((Number(c.dmg) || 0) > bestDmg) {
        bestDmg = Number(c.dmg) || 0;
        best = idx;
      }
    });
    return best;
  }

  function mapCalcTierToDmgType(tier) {
    if (tier === 'plasma') return 'sideros_plasma';
    if (tier === 'partial') return 'no_armor_bypass';
    return 'ability';
  }

  function buildArmorCalcModule(kits) {
    const heroOpts = kits.map((k) => `<option value="${escHtml(k.tag)}">${escHtml(k.name)} (пик ${getMaxCalcDmg(k).toFixed(1)} HP)</option>`).join('');

    return `
      <section class="ch-panel" id="chArmorCalc">
        <div class="ch-panel-head">
          <div>
            <div class="ch-kicker">MODULE 04 // 3-TIER ARMOR PENETRATION &amp; TTK</div>
            <h3 class="ch-panel-title">Симулятор пробития брони и TTK (MC 26.3)</h3>
            <p class="ch-panel-desc">Реальные формулы брони, Защиты IV (EPF 16), плавления плазмы Сидероса и анти-хила <code>alc_antiheal_active</code>.</p>
          </div>
        </div>

        <div class="ch-armor-grid">
          <div class="ch-armor-controls">
            <div class="ch-field-row">
              <div class="ch-field">
                <label class="ch-field-lbl" for="chArmorHeroSel">Чемпион</label>
                <select class="ch-select" id="chArmorHeroSel">${heroOpts}</select>
              </div>
              <div class="ch-field">
                <label class="ch-field-lbl" for="chArmorSkillSel">Сигнатурное умение / комбо</label>
                <select class="ch-select" id="chArmorSkillSel"></select>
              </div>
            </div>

            <div class="ch-field">
              <span class="ch-field-lbl">Тир брони цели</span>
              <div class="ch-pill-group" id="chArmorTierPills">
                <button type="button" class="ch-opt-pill" data-ch-armor="naked">Без брони (0%)</button>
                <button type="button" class="ch-opt-pill" data-ch-armor="diamond">Алмаз (Prot IV)</button>
                <button type="button" class="ch-opt-pill is-active" data-ch-armor="netherite">Незерит (Prot IV)</button>
              </div>
            </div>

            <div class="ch-field">
              <span class="ch-field-lbl">Запас HP цели</span>
              <div class="ch-pill-group" id="chArmorHpPills">
                <button type="button" class="ch-opt-pill is-active" data-ch-hp="20">20 HP (10❤ Стандарт)</button>
                <button type="button" class="ch-opt-pill" data-ch-hp="40">40 HP (20❤ Бафф / Босс)</button>
              </div>
            </div>

            <div class="ch-field">
              <span class="ch-field-lbl">Тип урона и боевые модификаторы</span>
              <div class="ch-pill-group" id="chArmorTypePills">
                <button type="button" class="ch-opt-pill" data-ch-dmgtype="ability">ability (Броня + Prot IV)</button>
                <button type="button" class="ch-opt-pill" data-ch-dmgtype="no_armor_bypass">no_armor_bypass (Только Prot IV)</button>
                <button type="button" class="ch-opt-pill is-plasma is-active" data-ch-dmgtype="sideros_plasma">sideros_plasma (Плавление)</button>
                <button type="button" class="ch-opt-pill is-antiheal" id="chAntihealToggle" data-ch-antiheal="toggle">antiheal_active (Блок хила)</button>
              </div>
            </div>

            <div class="ch-melt-box" id="chMeltBox">
              <span class="ch-field-lbl" style="color:#fde68a;">Степень плавления Токамака (Melt)</span>
              <div class="ch-pill-group" id="chArmorMeltPills">
                <button type="button" class="ch-opt-pill is-plasma" data-ch-melt="40">-40% (I)</button>
                <button type="button" class="ch-opt-pill is-plasma" data-ch-melt="52">-52% (II)</button>
                <button type="button" class="ch-opt-pill is-plasma is-active" data-ch-melt="65">-65% (III)</button>
              </div>
            </div>
          </div>

          <div class="ch-armor-output">
            <div class="ch-hp-stage-head">
              <span class="ch-hp-title">HP DEPLETION TELEMETRY</span>
              <span class="ch-hp-readout" id="chHpReadout">—</span>
            </div>

            <div class="ch-hp-svg-wrap">
              <svg class="ch-hp-svg" viewBox="0 0 440 40" preserveAspectRatio="none" role="img" aria-label="Шкала потери здоровья цели">
                <defs>
                  <linearGradient id="chHpRemainGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#34d399" />
                    <stop offset="60%" stop-color="#fbbf24" />
                    <stop offset="100%" stop-color="#fb7185" />
                  </linearGradient>
                  <linearGradient id="chHpChunkGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stop-color="#fb7185" stop-opacity="0.95" />
                    <stop offset="100%" stop-color="#ef4444" stop-opacity="0.55" />
                  </linearGradient>
                </defs>
                <rect x="0" y="6" width="440" height="28" rx="9" fill="rgba(255,255,255,0.06)" stroke="rgba(255,255,255,0.14)" stroke-width="1" />
                <rect id="chHpRemainBar" x="2" y="8" width="220" height="24" rx="7" fill="url(#chHpRemainGrad)" />
                <rect id="chHpChunkBar" x="222" y="8" width="120" height="24" rx="7" fill="url(#chHpChunkGrad)" />
                <g stroke="rgba(7,9,18,0.45)" stroke-width="1.2">
                  <line x1="44" y1="8" x2="44" y2="32" />
                  <line x1="88" y1="8" x2="88" y2="32" />
                  <line x1="132" y1="8" x2="132" y2="32" />
                  <line x1="176" y1="8" x2="176" y2="32" />
                  <line x1="220" y1="8" x2="220" y2="32" />
                  <line x1="264" y1="8" x2="264" y2="32" />
                  <line x1="308" y1="8" x2="308" y2="32" />
                  <line x1="352" y1="8" x2="352" y2="32" />
                  <line x1="396" y1="8" x2="396" y2="32" />
                </g>
              </svg>
            </div>

            <div class="ch-armor-kpis">
              <div class="ch-akpi is-dmg">
                <div class="ch-akpi-lbl">Итоговый урон (Mitigated)</div>
                <div class="ch-akpi-val" id="chKpiFinal">—</div>
                <div class="ch-akpi-sub" id="chKpiHearts">—</div>
              </div>
              <div class="ch-akpi is-raw">
                <div class="ch-akpi-lbl">Исходный / True урон</div>
                <div class="ch-akpi-val" id="chKpiRaw">—</div>
                <div class="ch-akpi-sub" id="chKpiBlocked">—</div>
              </div>
              <div class="ch-akpi is-pen">
                <div class="ch-akpi-lbl">Пробитие брони (Bypass)</div>
                <div class="ch-akpi-val" id="chKpiBypass">—</div>
                <div class="ch-akpi-sub" id="chKpiMitPct">—</div>
              </div>
              <div class="ch-akpi is-ttk">
                <div class="ch-akpi-lbl">Ударов до убийства / TTK</div>
                <div class="ch-akpi-val" id="chKpiTtk">—</div>
                <div class="ch-akpi-sub" id="chKpiSustain">—</div>
              </div>
            </div>

            <div class="ch-armor-formula" id="chArmorFormula"></div>
          </div>
        </div>
      </section>
    `;
  }

  function populateArmorSkills(heroTag, autoSelectBest) {
    const k = findKit(heroTag);
    const skillSel = document.getElementById('chArmorSkillSel');
    if (!k || !skillSel) return;

    const list = Array.isArray(k.calc) && k.calc.length
      ? k.calc
      : [{ label: 'Базовый комбо-удар', dmg: 8.0, tier: 'partial' }];

    skillSel.innerHTML = list.map((c, idx) => (
      `<option value="${idx}">${escHtml(c.label)} (${Number(c.dmg).toFixed(1)} HP)</option>`
    )).join('');

    const idx = autoSelectBest ? getBestSkillIdx(k) : clamp(armorState.skillIdx, 0, list.length - 1);
    armorState.skillIdx = idx;
    skillSel.value = String(idx);

    if (autoSelectBest && list[idx]) {
      armorState.dmgType = mapCalcTierToDmgType(list[idx].tier);
      syncArmorControlUI();
    }
  }

  function syncArmorControlUI() {
    const heroSel = document.getElementById('chArmorHeroSel');
    if (heroSel) heroSel.value = armorState.heroTag;

    document.querySelectorAll('#chArmorTierPills .ch-opt-pill').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-ch-armor') === armorState.armorKey);
    });
    document.querySelectorAll('#chArmorHpPills .ch-opt-pill').forEach((b) => {
      b.classList.toggle('is-active', Number(b.getAttribute('data-ch-hp')) === armorState.targetHp);
    });
    document.querySelectorAll('#chArmorTypePills [data-ch-dmgtype]').forEach((b) => {
      b.classList.toggle('is-active', b.getAttribute('data-ch-dmgtype') === armorState.dmgType);
    });
    const ahBtn = document.getElementById('chAntihealToggle');
    if (ahBtn) ahBtn.classList.toggle('is-active', armorState.antiheal);

    const meltBox = document.getElementById('chMeltBox');
    if (meltBox) meltBox.classList.toggle('is-hidden', armorState.dmgType !== 'sideros_plasma');

    document.querySelectorAll('#chArmorMeltPills .ch-opt-pill').forEach((b) => {
      b.classList.toggle('is-active', Number(b.getAttribute('data-ch-melt')) === armorState.meltPct);
    });
  }

  function computeArmorDamage(animate) {
    const k = findKit(armorState.heroTag);
    if (!k) return;
    const list = Array.isArray(k.calc) && k.calc.length
      ? k.calc
      : [{ label: 'Базовый комбо-удар', dmg: 8.0, tier: 'partial' }];
    const item = list[armorState.skillIdx] || list[0];
    const raw = Math.max(0.5, Number(item.dmg) || 8.0);
    const ap = ARMOR_TIERS[armorState.armorKey] || ARMOR_TIERS.netherite;
    const epfRed = Math.min(20, ap.epf) / 25;

    let finalDmg = raw;
    let formulaTxt = '';

    if (armorState.dmgType === 'no_armor_bypass') {
      finalDmg = raw * (1 - epfRed);
      formulaTxt = `<strong>no_armor_bypass</strong> по «${ap.label}»: сырая броня полностью пробита, Защита IV (EPF ${ap.epf}) режет <strong>${(epfRed * 100).toFixed(0)}%</strong> урона.`;
    } else if (armorState.dmgType === 'sideros_plasma') {
      const shred = armorState.meltPct / 100;
      const effArmor = ap.armor * (1 - shred);
      const effTough = ap.toughness * (1 - shred);
      const armRed = Math.min(20, Math.max(effArmor / 5, effArmor - (4 * raw) / (effTough + 8))) / 25;
      finalDmg = raw * (1 - armRed);
      formulaTxt = `<strong>sideros_plasma</strong> (плавление <strong>-${armorState.meltPct}%</strong>) по «${ap.label}»: эфф. броня <strong>${effArmor.toFixed(1)}</strong>, стойкость <strong>${effTough.toFixed(1)}</strong>, без двойного среза Prot IV (поглощение <strong>${(armRed * 100).toFixed(1)}%</strong>).`;
    } else {
      const armRed = Math.min(20, Math.max(ap.armor / 5, ap.armor - (4 * raw) / (ap.toughness + 8))) / 25;
      finalDmg = raw * (1 - armRed) * (1 - epfRed);
      formulaTxt = `<strong>ability</strong> (физический/обычный) по «${ap.label}»: броня режет <strong>${(armRed * 100).toFixed(1)}%</strong> + Prot IV <strong>${(epfRed * 100).toFixed(0)}%</strong>.`;
    }

    const hp = armorState.targetHp;
    const remain = Math.max(0, hp - finalDmg);
    const bypassPct = clamp((finalDmg / raw) * 100, 0, 100);
    const mitPct = 100 - bypassPct;
    const blocked = Math.max(0, raw - finalDmg);

    // Cadence-aware TTK (antiheal blocks 1.2 HP/s passive regen/sustain)
    const hitCadenceSec = 1.65;
    const regenPerHit = armorState.antiheal ? 0 : 1.2 * hitCadenceSec;
    const netPerHit = Math.max(0.35, finalDmg - regenPerHit * 0.45);
    const hitsToKill = Math.ceil(hp / (armorState.antiheal ? finalDmg : netPerHit));
    const estTtkSec = Math.max(0.4, (hitsToKill - 1) * hitCadenceSec + 0.55);

    const hpReadout = document.getElementById('chHpReadout');
    if (hpReadout) {
      hpReadout.textContent = `${remain.toFixed(2)} / ${hp} HP осталось (−${finalDmg.toFixed(2)} HP за удар)`;
    }

    const remainW = clamp((remain / hp) * 436, 0, 436);
    const chunkW = clamp((Math.min(finalDmg, hp) / hp) * 436, 0, 436 - remainW);
    const remainBar = document.getElementById('chHpRemainBar');
    const chunkBar = document.getElementById('chHpChunkBar');

    if (remainBar && chunkBar) {
      if (animate && window.gsap) {
        window.gsap.to(remainBar, { attr: { width: remainW.toFixed(1) }, duration: 0.42, ease: 'power2.out' });
        window.gsap.to(chunkBar, { attr: { x: (2 + remainW).toFixed(1), width: chunkW.toFixed(1) }, duration: 0.42, ease: 'power2.out' });
      } else {
        remainBar.setAttribute('width', remainW.toFixed(1));
        chunkBar.setAttribute('x', (2 + remainW).toFixed(1));
        chunkBar.setAttribute('width', chunkW.toFixed(1));
      }
    }

    const setTxt = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
    setTxt('chKpiFinal', `${finalDmg.toFixed(2)} HP`);
    setTxt('chKpiHearts', `${(finalDmg / 2).toFixed(2)} ❤ (${((finalDmg / hp) * 100).toFixed(1)}% макс. HP)`);
    setTxt('chKpiRaw', `${raw.toFixed(2)} HP`);
    setTxt('chKpiBlocked', `Поглощено броней: ${blocked.toFixed(2)} HP`);
    setTxt('chKpiBypass', `${bypassPct.toFixed(1)}%`);
    setTxt('chKpiMitPct', `Срез защиты: −${mitPct.toFixed(1)}%`);
    setTxt('chKpiTtk', `${hitsToKill} уд. · ~${estTtkSec.toFixed(1)} с`);
    setTxt('chKpiSustain', armorState.antiheal
      ? 'antiheal_active: лечение цели заблокировано (0 HP/с)'
      : 'Без анти-хила: учтён базовый сустейн цели');

    const formulaEl = document.getElementById('chArmorFormula');
    if (formulaEl) {
      formulaEl.innerHTML = formulaTxt + (armorState.antiheal
        ? ' <span style="color:#fda4af;"><strong>+ alc_antiheal_active:</strong> регенерация и мгновенный хил цели заблокированы.</span>'
        : '');
    }
  }

  /* ========================================================================
     MOUNT & EVENTS
     ======================================================================== */
  function bindEvents(root, kits) {
    // Module 1: Spectrum Ruler
    root.addEventListener('click', (ev) => {
      const pin = ev.target.closest('[data-ch-pin]');
      if (pin) {
        playSfx('click');
        renderTelemetryCard(pin.getAttribute('data-ch-pin'), true);
        return;
      }

      const focusBtn = ev.target.closest('[data-ch-focus]');
      if (focusBtn) {
        playSfx('click');
        renderTelemetryCard(focusBtn.getAttribute('data-ch-focus'), true);
        return;
      }

      const openHeroBtn = ev.target.closest('[data-ch-open-hero]');
      if (openHeroBtn) {
        jumpToHero(openHeroBtn.getAttribute('data-ch-open-hero'));
        return;
      }

      const openReelBtn = ev.target.closest('[data-ch-open-reel]');
      if (openReelBtn) {
        triggerHeroReel(openReelBtn.getAttribute('data-ch-open-reel'));
        return;
      }

      const sendRadarBtn = ev.target.closest('[data-ch-send-radar]');
      if (sendRadarBtn) {
        playSfx('click');
        const tag = sendRadarBtn.getAttribute('data-ch-send-radar');
        const nextB = tag === radarTagB ? (radarTagA === tag ? 'ruben' : radarTagA) : radarTagB;
        updateRadar(tag, nextB, true);
        const radarEl = document.getElementById('chDualRadar');
        if (radarEl) radarEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }

      const tierBtn = ev.target.closest('[data-ch-tier-mode]');
      if (tierBtn) {
        playSfx('click');
        renderTierDeck(tierBtn.getAttribute('data-ch-tier-mode'), true);
        return;
      }

      const armorBtn = ev.target.closest('[data-ch-armor]');
      if (armorBtn) {
        playSfx('click');
        armorState.armorKey = armorBtn.getAttribute('data-ch-armor');
        syncArmorControlUI();
        computeArmorDamage(true);
        return;
      }

      const hpBtn = ev.target.closest('[data-ch-hp]');
      if (hpBtn) {
        playSfx('click');
        armorState.targetHp = Number(hpBtn.getAttribute('data-ch-hp')) || 20;
        syncArmorControlUI();
        computeArmorDamage(true);
        return;
      }

      const dmgTypeBtn = ev.target.closest('[data-ch-dmgtype]');
      if (dmgTypeBtn) {
        playSfx('click');
        armorState.dmgType = dmgTypeBtn.getAttribute('data-ch-dmgtype');
        syncArmorControlUI();
        computeArmorDamage(true);
        return;
      }

      const antihealBtn = ev.target.closest('[data-ch-antiheal]');
      if (antihealBtn) {
        playSfx('click');
        armorState.antiheal = !armorState.antiheal;
        syncArmorControlUI();
        computeArmorDamage(true);
        return;
      }

      const meltBtn = ev.target.closest('[data-ch-melt]');
      if (meltBtn) {
        playSfx('click');
        armorState.meltPct = Number(meltBtn.getAttribute('data-ch-melt')) || 65;
        syncArmorControlUI();
        computeArmorDamage(true);
      }
    });

    // Magnetic hover on ruler pins
    root.querySelectorAll('#chMedianRuler .ch-pin').forEach((pin) => {
      pin.addEventListener('mouseenter', () => {
        const tag = pin.getAttribute('data-ch-pin');
        if (tag && tag !== activeRulerTag) {
          renderTelemetryCard(tag, false);
        }
      });
    });

    // Module 2: Radar controls
    const selA = document.getElementById('chRadarSelA');
    const selB = document.getElementById('chRadarSelB');
    const swapBtn = document.getElementById('chRadarSwapBtn');
    const randBtn = document.getElementById('chRadarRandBtn');

    if (selA) selA.addEventListener('change', () => { playSfx('click'); updateRadar(selA.value, radarTagB, true); });
    if (selB) selB.addEventListener('change', () => { playSfx('click'); updateRadar(radarTagA, selB.value, true); });
    if (swapBtn) {
      swapBtn.addEventListener('click', () => {
        playSfx('click');
        updateRadar(radarTagB, radarTagA, true);
      });
    }
    if (randBtn) {
      randBtn.addEventListener('click', () => {
        playSfx('click');
        if (kits.length < 2) return;
        const idxA = Math.floor(Math.random() * kits.length);
        let idxB = Math.floor(Math.random() * (kits.length - 1));
        if (idxB >= idxA) idxB += 1;
        updateRadar(kits[idxA].tag, kits[idxB].tag, true);
      });
    }

    // Module 4: Armor hero & skill dropdowns
    const armorHeroSel = document.getElementById('chArmorHeroSel');
    const armorSkillSel = document.getElementById('chArmorSkillSel');
    if (armorHeroSel) {
      armorHeroSel.addEventListener('change', () => {
        playSfx('click');
        armorState.heroTag = armorHeroSel.value;
        populateArmorSkills(armorState.heroTag, true);
        computeArmorDamage(true);
      });
    }
    if (armorSkillSel) {
      armorSkillSel.addEventListener('change', () => {
        playSfx('click');
        armorState.skillIdx = parseInt(armorSkillSel.value, 10) || 0;
        const k = findKit(armorState.heroTag);
        const item = k && k.calc ? k.calc[armorState.skillIdx] : null;
        if (item && item.tier) {
          armorState.dmgType = mapCalcTierToDmgType(item.tier);
          syncArmorControlUI();
        }
        computeArmorDamage(true);
      });
    }
  }

  function animateEntrance(root) {
    if (!window.gsap || !root) return;
    const panels = root.querySelectorAll('.ch-hud-banner, .ch-panel');
    window.gsap.fromTo(
      panels,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.45, stagger: 0.08, ease: 'power3.out', clearProps: 'transform' }
    );
  }

  function mount() {
    const viewCombat = document.getElementById('view-combat');
    const kits = getKits();
    if (!viewCombat || !kits.length) return;
    if (document.getElementById('combatHudRoot')) return;

    const minTotal = Math.min(...kits.map((k) => Number(k.total) || 999));
    const maxTotal = Math.max(...kits.map((k) => Number(k.total) || 0));

    const root = document.createElement('div');
    root.className = 'ch-root';
    root.id = 'combatHudRoot';
    root.innerHTML = `
      <div class="ch-hud-banner">
        <div class="ch-hud-banner-left">
          <div class="ch-kicker"><span class="ch-kicker-dot"></span>INTELCORIA COMBAT TELEMETRY // MC 26.3</div>
          <h2 class="ch-hud-title">Кибер-аналитика баланса, 5-осевой радар и симулятор TTK</h2>
          <p class="ch-hud-sub">Живая панель калибровки 17 чемпионов вокруг медианы 231.2 PBS с расчётом пробития брони и анти-хила.</p>
        </div>
        <div class="ch-hud-pills">
          <div class="ch-kpi-pill is-gold"><span>Медиана PBS</span><strong>231.2</strong></div>
          <div class="ch-kpi-pill"><span>Коридор</span><strong>${minTotal.toFixed(1)}–${maxTotal.toFixed(1)}</strong></div>
          <div class="ch-kpi-pill is-emerald"><span>Critical Alerts</span><strong>0 / 17</strong></div>
        </div>
      </div>
      ${buildRulerModule(kits)}
      ${buildRadarModule(kits)}
      ${buildTierDeckModule()}
      ${buildArmorCalcModule(kits)}
    `;

    const banner = viewCombat.querySelector('.banner-inline');
    if (banner && banner.parentNode === viewCombat) {
      banner.insertAdjacentElement('afterend', root);
    } else {
      viewCombat.prepend(root);
    }

    bindEvents(root, kits);

    // Initialize all 4 modules
    renderTelemetryCard('ruben', false);
    updateRadar('sideros', 'ruben', false);
    renderTierDeck('pbs', false);
    populateArmorSkills('sideros', true);
    syncArmorControlUI();
    computeArmorDamage(false);

    // Entrance animation when #view-combat becomes active
    if (viewCombat.classList.contains('active')) {
      animateEntrance(root);
    }
    const observer = new MutationObserver(() => {
      if (viewCombat.classList.contains('active')) {
        animateEntrance(root);
      }
    });
    observer.observe(viewCombat, { attributes: true, attributeFilter: ['class'] });

    window.IntelcoriaCombatHud = {
      focusChampion(tag) { renderTelemetryCard(tag, true); },
      setRadarPair(a, b) { updateRadar(a, b, true); },
      setTierMode(mode) { renderTierDeck(mode, true); },
      setArmorTarget(opts) {
        Object.assign(armorState, opts || {});
        populateArmorSkills(armorState.heroTag, false);
        syncArmorControlUI();
        computeArmorDamage(true);
      },
      refresh() {
        renderTelemetryCard(activeRulerTag, false);
        updateRadar(radarTagA, radarTagB, false);
        renderTierDeck(activeTierMode, false);
        computeArmorDamage(false);
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mount);
  } else {
    mount();
  }
})();

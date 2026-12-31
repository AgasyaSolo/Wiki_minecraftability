/* ==========================================================================
   INTELCORIA WIKI — EDITORIAL GRAPHIC DESIGN & HYPERFRAMES MOTION ENGINE
   Modular script: assets/editorial.js
   Enhances Overview with Monumental Editorial Hero Stage + Interactive
   HyperFrames GSAP Reel Modal, and upgrades renderHeroShowcase() with the
   Violet Evergarden Editorial Poster-Zine Dossier for all 17 Champions.
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_MODE_KEY = 'intelcoria_ed_dossier_mode';
  const STORAGE_THEME_KEY = 'intelcoria_ed_zine_theme';

  let dossierMode = 'poster'; // 'poster' | 'classic'
  let zineTheme = 'obsidian'; // 'obsidian' | 'paper'
  let heroStageIdx = 0;
  let origRenderHeroShowcase = null;

  // Active GSAP timelines (killed cleanly on re-render)
  let stageTl = null;
  let stageOrbitTween = null;
  let zineTl = null;
  let zineOrbitTween = null;

  // HyperFrames Reel state
  let reelTl = null;
  let reelRafId = null;
  let reelPlaying = false;
  let reelTime = 0;
  let reelLastTs = 0;
  const REEL_DURATION = 18;

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function safeGetStorage(key, fallback) {
    try {
      const v = window.localStorage.getItem(key);
      return v || fallback;
    } catch (_) {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, value);
    } catch (_) {
      // ignore storage quota / privacy mode errors
    }
  }

  function escHtml(val) {
    if (typeof window.esc === 'function') return window.esc(val);
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function getKitIndex(tag) {
    if (typeof KITS === 'undefined' || !Array.isArray(KITS)) return 0;
    const idx = KITS.findIndex((x) => x.tag === tag);
    return idx >= 0 ? idx : 0;
  }

  function getFactionSafe(tag) {
    if (typeof getHeroFaction === 'function') return getHeroFaction(tag);
    if (typeof LORE_FACTIONS !== 'undefined' && LORE_FACTIONS.length) {
      return LORE_FACTIONS.find((f) => f.members && f.members.includes(tag)) || LORE_FACTIONS[0];
    }
    return { id: 'tetra', name: 'Тетрархия', tag: 'Опора мира', color: '#818cf8', motto: '' };
  }

  function getDossierSafe(tag) {
    if (typeof LORE_DOSSIER !== 'undefined' && LORE_DOSSIER[tag]) return LORE_DOSSIER[tag];
    return null;
  }

  function getDialoguesSafe(tag) {
    if (typeof getHeroDialogues === 'function') return getHeroDialogues(tag) || [];
    return [];
  }

  function getSceneFallback(facId) {
    const map = {
      tetra: 'assets/lore/faction_tetra.jpg',
      outlaws: 'assets/lore/faction_outlaws.jpg',
      apex: 'assets/lore/faction_apex.jpg',
      limitbreak: 'assets/lore/faction_limitbreak.jpg'
    };
    return map[facId] || 'assets/lore/vs_arena_bg.jpg';
  }

  // Inline editorial SVG ornaments
  function svgConcentricRings() {
    return `
      <svg class="ed-concentric-svg" viewBox="0 0 420 420" fill="none" aria-hidden="true">
        <g class="ed-orbit-outer" transform-origin="210 210">
          <circle cx="210" cy="210" r="196" stroke="var(--z-ring)" stroke-width="1" stroke-dasharray="6 6"/>
          <circle cx="210" cy="210" r="174" stroke="var(--z-ring)" stroke-width="1.2"/>
          <line x1="210" y1="6" x2="210" y2="28" stroke="var(--kc)" stroke-width="1.5"/>
          <line x1="210" y1="392" x2="210" y2="414" stroke="var(--kc)" stroke-width="1.5"/>
          <line x1="6" y1="210" x2="28" y2="210" stroke="var(--kc)" stroke-width="1.5"/>
          <line x1="392" y1="210" x2="414" y2="210" stroke="var(--kc)" stroke-width="1.5"/>
        </g>
        <g class="ed-orbit-inner" transform-origin="210 210">
          <circle cx="210" cy="210" r="146" stroke="var(--z-ring)" stroke-width="0.9" opacity="0.72"/>
          <circle cx="210" cy="210" r="118" stroke="var(--kc)" stroke-width="0.8" stroke-dasharray="3 9" opacity="0.55"/>
        </g>
      </svg>
    `;
  }

  function svgStackedCircles(count, r) {
    const step = r * 1.45;
    const h = r * 2 + step * (count - 1) + 4;
    const w = r * 2 + 4;
    let circles = '';
    for (let i = 0; i < count; i++) {
      circles += `<circle cx="${r + 2}" cy="${r + 2 + i * step}" r="${r}" stroke="var(--z-line-strong)" stroke-width="1.15" fill="none"/>`;
    }
    return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" aria-hidden="true">${circles}</svg>`;
  }

  function svgCrosshair() {
    return `
      <svg class="ed-crosshair-svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" aria-hidden="true">
        <line x1="12" y1="2" x2="12" y2="22"/>
        <line x1="2" y1="12" x2="22" y2="12"/>
        <circle cx="12" cy="12" r="4" opacity="0.55"/>
      </svg>
    `;
  }

  function svgFlowerEmblem() {
    return `
      <svg class="ed-emblem-svg" viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="1.2" aria-hidden="true">
        <circle cx="24" cy="24" r="4.5"/>
        <ellipse cx="24" cy="12" rx="4.5" ry="9"/>
        <ellipse cx="24" cy="36" rx="4.5" ry="9"/>
        <ellipse cx="12" cy="24" rx="9" ry="4.5"/>
        <ellipse cx="36" cy="24" rx="9" ry="4.5"/>
        <ellipse cx="24" cy="12" rx="4" ry="8.5" transform="rotate(45 24 24)"/>
        <ellipse cx="24" cy="36" rx="4" ry="8.5" transform="rotate(45 24 24)"/>
        <ellipse cx="24" cy="12" rx="4" ry="8.5" transform="rotate(-45 24 24)"/>
        <ellipse cx="24" cy="36" rx="4" ry="8.5" transform="rotate(-45 24 24)"/>
      </svg>
    `;
  }

  // =========================================================================
  // A. MONUMENTAL EDITORIAL HERO STAGE (Home / Overview)
  // =========================================================================
  function mountSidebarLaunchButton() {
    const scroll = document.querySelector('#sidebar .sb-scroll');
    if (!scroll || document.getElementById('edSbReelLaunch')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'edSbReelLaunch';
    btn.className = 'ed-sb-launch';
    btn.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:8px;">
        <span class="ed-sb-launch-dot"></span>
        <span>&#9654; HyperFrames Reel</span>
      </span>
      <span style="opacity:0.65;">18s</span>
    `;
    btn.addEventListener('click', () => openHyperFramesReel());
    const firstLbl = scroll.querySelector('.sb-group-lbl');
    if (firstLbl && firstLbl.parentNode) {
      firstLbl.parentNode.insertBefore(btn, firstLbl);
    } else {
      scroll.prepend(btn);
    }
  }

  function mountEditorialHeroStage() {
    const overview = document.getElementById('view-overview');
    if (!overview || typeof KITS === 'undefined' || !KITS.length) return;

    let stage = document.getElementById('edHeroStage');
    if (!stage) {
      stage = document.createElement('div');
      stage.id = 'edHeroStage';
      stage.className = 'ed-hero-stage';
      stage.setAttribute('role', 'region');
      stage.setAttribute('aria-label', 'Интелкория — Редакционная витрина чемпионов');
      overview.prepend(stage);
    }

    // Default to Sideros on first load if available
    const siderosIdx = KITS.findIndex((x) => x.tag === 'sideros');
    if (siderosIdx >= 0 && heroStageIdx === 0) {
      heroStageIdx = siderosIdx;
    }

    renderEditorialHeroStage(false);
  }

  function renderEditorialHeroStage(animate) {
    const stage = document.getElementById('edHeroStage');
    if (!stage || typeof KITS === 'undefined' || !KITS.length) return;

    heroStageIdx = ((heroStageIdx % KITS.length) + KITS.length) % KITS.length;
    const k = KITS[heroStageIdx];
    const d = getDossierSafe(k.tag);
    const fac = getFactionSafe(k.tag);
    const idxStr = pad2(heroStageIdx + 1);
    const totalStr = pad2(KITS.length);
    const pct = ((heroStageIdx + 1) / KITS.length) * 100;
    const inkSrc = `assets/editorial/${k.tag}_ink.jpg`;
    const fallbackImg = k.img || 'assets/lore/vs_arena_bg.jpg';

    stage.style.setProperty('--kc', k.color || '#e11d48');
    stage.style.setProperty('--kc2', k.color2 || k.color || '#fb7185');

    stage.innerHTML = `
      <div class="ed-hero-main">
        <div class="ed-hero-topbar">
          <span>INTELCORIA // ТЕТРАРХИЯ</span>
          <span class="ed-hero-topbar-mid">
            <span class="ed-hero-topbar-dot"></span>
            <span>${escHtml(fac.name)}</span>
          </span>
          <span>ARCHIVE 26.3 &bull; ${idxStr} / ${totalStr}</span>
        </div>

        <div class="ed-hero-body">
          <div class="ed-hero-copy">
            <div class="ed-hero-eyebrow ed-st-anim">
              <span class="ed-hero-eyebrow-line"></span>
              <span>${escHtml(d ? d.codex : k.roleLabel)}</span>
            </div>
            <h1 class="ed-hero-title ed-st-anim">${escHtml(k.name)}</h1>
            <p class="ed-hero-subtitle ed-st-anim">${escHtml(k.title || k.roleLabel)} &middot; Тир ${escHtml(k.tier || 'A')} &middot; PBS ${Number(k.total || 0).toFixed(1)}</p>
            <p class="ed-hero-quote ed-st-anim">${escHtml(d ? d.quote : k.note)}</p>

            <div class="ed-hero-actions ed-st-anim">
              <button type="button" class="ed-circle-cta" data-ed-open-kit="${escHtml(k.tag)}">
                <span class="ed-circle-cta-ring"><span class="ed-circle-cta-arrow">&rarr;</span></span>
                <span>Открыть досье</span>
              </button>
              <button type="button" class="ed-reel-btn" data-ed-open-reel="1">
                <span>&#9654;</span>
                <span>HyperFrames Reel</span>
              </button>
            </div>
          </div>

          <div class="ed-hero-visual">
            <div class="ed-hero-orb"></div>
            <div class="ed-hero-sub-orb"></div>
            <svg class="ed-hero-rings-svg" viewBox="0 0 400 400" fill="none" aria-hidden="true">
              <circle cx="200" cy="200" r="186" stroke="rgba(255,255,255,0.22)" stroke-width="1" stroke-dasharray="5 7"/>
              <circle cx="200" cy="200" r="168" stroke="rgba(255,255,255,0.14)" stroke-width="1"/>
              <line x1="200" y1="6" x2="200" y2="26" stroke="var(--kc)" stroke-width="1.5"/>
              <line x1="200" y1="374" x2="200" y2="394" stroke="var(--kc)" stroke-width="1.5"/>
            </svg>
            <div class="ed-hero-portrait-wrap">
              <img src="${escHtml(inkSrc)}" alt="${escHtml(k.name)}" data-ed-fb="portrait">
              <div class="ed-hero-portrait-tag">
                <span>${escHtml(k.slots)} СЛОТОВ</span>
                <span>SECTOR ${idxStr}</span>
              </div>
            </div>
          </div>
        </div>

        <div class="ed-hero-footer">
          <div class="ed-scrubber">
            <span class="ed-scrubber-num">${idxStr}</span>
            <div class="ed-scrubber-track" id="edHeroScrubber" role="slider" tabindex="0"
                 aria-label="Выбор чемпиона" aria-valuemin="1" aria-valuemax="${KITS.length}" aria-valuenow="${heroStageIdx + 1}">
              <div class="ed-scrubber-rail">
                <div class="ed-scrubber-fill" style="width:${pct.toFixed(2)}%"></div>
              </div>
            </div>
            <span class="ed-scrubber-num muted">${totalStr}</span>
          </div>

          <div class="ed-hero-nav-btns">
            <button type="button" class="ed-nav-arrow" data-ed-stage-step="-1" title="Предыдущий чемпион" aria-label="Предыдущий чемпион">&larr;</button>
            <button type="button" class="ed-nav-arrow" data-ed-stage-step="1" title="Следующий чемпион" aria-label="Следующий чемпион">&rarr;</button>
          </div>
        </div>
      </div>

      <aside class="ed-hero-rail" aria-hidden="true">
        <div class="ed-rail-vert">INTELCORIA // SECTOR ${idxStr}</div>
        <div class="ed-rail-divider"></div>
        <div class="ed-rail-vert" style="color:var(--kc);">${escHtml(fac.tag || fac.name)}</div>
        <div class="ed-rail-coords">
          55.${pad2(heroStageIdx + 1)}16&deg; N<br>
          37.${pad2(heroStageIdx + 17)}81&deg; E<br>
          RIFT-${idxStr}
        </div>
      </aside>
    `;

    bindEditorialHeroStageEvents(stage, fallbackImg);
    animateEditorialHeroStage(stage);
  }

  function attachSafeFallback(img, fallbackSrc) {
    if (!img || !fallbackSrc) return;
    const apply = () => {
      if (img.dataset.edFbDone) return;
      img.dataset.edFbDone = '1';
      img.src = fallbackSrc;
    };
    img.addEventListener('error', apply, { once: true });
    if (img.complete && img.naturalWidth === 0) apply();
  }

  function bindEditorialHeroStageEvents(stage, fallbackImg) {
    attachSafeFallback(stage.querySelector('img[data-ed-fb="portrait"]'), fallbackImg);
    const openBtn = stage.querySelector('[data-ed-open-kit]');
    if (openBtn) {
      openBtn.addEventListener('click', () => {
        const tag = openBtn.getAttribute('data-ed-open-kit');
        if (typeof goView === 'function') goView('kits');
        if (typeof selectKit === 'function') selectKit(tag);
      });
    }

    const reelBtn = stage.querySelector('[data-ed-open-reel]');
    if (reelBtn) {
      reelBtn.addEventListener('click', () => openHyperFramesReel());
    }

    stage.querySelectorAll('[data-ed-stage-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = Number(btn.getAttribute('data-ed-stage-step')) || 1;
        heroStageIdx += step;
        renderEditorialHeroStage(true);
      });
    });

    const scrubber = stage.querySelector('#edHeroScrubber');
    if (scrubber) {
      const scrubToEvent = (ev) => {
        const rect = scrubber.getBoundingClientRect();
        if (!rect.width) return;
        const ratio = Math.max(0, Math.min(0.9999, (ev.clientX - rect.left) / rect.width));
        const nextIdx = Math.floor(ratio * KITS.length);
        if (nextIdx !== heroStageIdx) {
          heroStageIdx = nextIdx;
          renderEditorialHeroStage(true);
        }
      };
      scrubber.addEventListener('click', scrubToEvent);
      scrubber.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowRight' || e.key === 'ArrowUp') {
          e.preventDefault();
          heroStageIdx += 1;
          renderEditorialHeroStage(true);
        } else if (e.key === 'ArrowLeft' || e.key === 'ArrowDown') {
          e.preventDefault();
          heroStageIdx -= 1;
          renderEditorialHeroStage(true);
        }
      });
    }
  }

  function animateEditorialHeroStage(stage) {
    if (stageTl) {
      stageTl.kill();
      stageTl = null;
    }
    if (stageOrbitTween) {
      stageOrbitTween.kill();
      stageOrbitTween = null;
    }
    if (prefersReducedMotion() || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;
    const animItems = stage.querySelectorAll('.ed-st-anim');
    const orb = stage.querySelector('.ed-hero-orb');
    const portrait = stage.querySelector('.ed-hero-portrait-wrap');
    const rings = stage.querySelector('.ed-hero-rings-svg');

    stageTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (orb) {
      stageTl.fromTo(orb, { scale: 0.78, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.65 }, 0);
    }
    if (portrait) {
      stageTl.fromTo(
        portrait,
        { y: 24, scale: 0.94, opacity: 0, clipPath: 'inset(12% 0% 0% 0% round 134px 134px 20px 20px)' },
        { y: 0, scale: 1, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 134px 134px 20px 20px)', duration: 0.68 },
        0.06
      );
    }
    if (animItems.length) {
      stageTl.fromTo(
        animItems,
        { y: 18, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.52, stagger: 0.065 },
        0.08
      );
    }
    if (rings) {
      stageOrbitTween = gsap.to(rings, {
        rotation: 360,
        duration: 46,
        repeat: -1,
        ease: 'none',
        transformOrigin: '50% 50%'
      });
    }
  }

  // =========================================================================
  // B. VIOLET EVERGARDEN EDITORIAL POSTER-ZINE DOSSIER (view-kits)
  // =========================================================================
  function buildDossierToolbarHtml(k, idx) {
    const idxStr = pad2(idx + 1);
    const totalStr = pad2(KITS.length);
    return `
      <div class="ed-dossier-toolbar" style="--kc:${escHtml(k.color)}">
        <div class="ed-toolbar-group">
          <div class="ed-seg-wrap" role="group" aria-label="Режим отображения досье">
            <button type="button" class="ed-seg-btn ${dossierMode === 'poster' ? 'active' : ''}" data-ed-mode="poster">&#10022; Постер-Досье</button>
            <button type="button" class="ed-seg-btn ${dossierMode === 'classic' ? 'active' : ''}" data-ed-mode="classic">Классический вид</button>
          </div>
          ${dossierMode === 'poster' ? `
            <div class="ed-seg-wrap" role="group" aria-label="Тема постера">
              <button type="button" class="ed-seg-btn ${zineTheme === 'obsidian' ? 'active' : ''}" data-ed-theme="obsidian">&#9790; Обсидиан</button>
              <button type="button" class="ed-seg-btn ${zineTheme === 'paper' ? 'active' : ''}" data-ed-theme="paper">&#9728; Бумага (Zine)</button>
            </div>
          ` : ''}
        </div>

        <div class="ed-toolbar-group">
          <span class="tier-badge tier-${escHtml(k.tier || 'A')}">Тир ${escHtml(k.tier || 'A')}</span>
          <span class="badge badge-ok">Total PBS ${Number(k.total || 0).toFixed(1)} (${escHtml(k.diff || '0%')})</span>
          <button type="button" class="btn" style="padding:5px 10px;font-size:0.75rem;" onclick="openCompareWith('${escHtml(k.tag)}')">&#9876;&#65039; Сравнить</button>
          <button type="button" class="ed-nav-arrow" data-ed-kit-step="-1" title="Предыдущий персонаж" aria-label="Предыдущий персонаж">&larr;</button>
          <span class="ed-toolbar-index">${idxStr} / ${totalStr}</span>
          <button type="button" class="ed-nav-arrow" data-ed-kit-step="1" title="Следующий персонаж" aria-label="Следующий персонаж">&rarr;</button>
        </div>
      </div>
    `;
  }

  function bindDossierToolbarEvents(container) {
    container.querySelectorAll('[data-ed-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextMode = btn.getAttribute('data-ed-mode');
        if (nextMode && nextMode !== dossierMode) {
          dossierMode = nextMode;
          safeSetStorage(STORAGE_MODE_KEY, dossierMode);
          window.renderHeroShowcase();
        }
      });
    });

    container.querySelectorAll('[data-ed-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTheme = btn.getAttribute('data-ed-theme');
        if (nextTheme && nextTheme !== zineTheme) {
          zineTheme = nextTheme;
          safeSetStorage(STORAGE_THEME_KEY, zineTheme);
          const zineEl = container.querySelector('.ed-zine');
          if (zineEl) {
            zineEl.classList.toggle('theme-paper', zineTheme === 'paper');
            container.querySelectorAll('[data-ed-theme]').forEach((b) => {
              b.classList.toggle('active', b.getAttribute('data-ed-theme') === zineTheme);
            });
          } else {
            window.renderHeroShowcase();
          }
        }
      });
    });

    container.querySelectorAll('[data-ed-kit-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = Number(btn.getAttribute('data-ed-kit-step')) || 1;
        const curTag = typeof selectedKitTag !== 'undefined' ? selectedKitTag : KITS[0].tag;
        const curIdx = getKitIndex(curTag);
        const nextKit = KITS[(curIdx + step + KITS.length) % KITS.length];
        if (nextKit && typeof selectKit === 'function') {
          selectKit(nextKit.tag);
        }
      });
    });
  }

  function renderEditorialPosterZine(k, idx) {
    const d = getDossierSafe(k.tag);
    const fac = getFactionSafe(k.tag);
    const dlgs = getDialoguesSafe(k.tag);
    const idxStr = pad2(idx + 1);
    const utagLabels = typeof UTILITY_TAG_LABELS !== 'undefined' ? UTILITY_TAG_LABELS : {};
    const utagsHtml = (k.tags || [])
      .map((t) => `<span class="ed-zine-pill">${escHtml(utagLabels[t] || t)}</span>`)
      .join('');

    const inkSrc = `assets/editorial/${k.tag}_ink.jpg`;
    const sceneSrc = `assets/editorial/${k.tag}_scene.jpg`;
    const sceneFallback = getSceneFallback(fac.id);
    const portraitFallback = k.img || sceneFallback;
    const quoteText = d ? d.quote : k.note;
    const quotePayload = escHtml(JSON.stringify(k.name + ': ' + quoteText));

    const dialoguesHtml = dlgs.length
      ? `
        <div class="hd-dialogues" style="--kc:${escHtml(k.color)}">
          <div class="hd-dlg-title">&#9876;&#65039; Реплики перед боем</div>
          ${dlgs
            .map((dl) => {
              const ok = KITS.find((x) => x.tag === dl.other);
              if (!ok) return '';
              return `
                <div class="hd-dlg-card">
                  <div class="hd-dlg-line">
                    <span class="hd-dlg-who" style="--wc:${escHtml(k.color)}">${k.img ? `<img src="${escHtml(k.img)}" alt="">` : ''}${escHtml(k.name)}:</span>
                    <span class="hd-dlg-text">&laquo;${escHtml(dl.mine)}&raquo;</span>
                  </div>
                  <div class="hd-dlg-line">
                    <span class="hd-dlg-who" style="--wc:${escHtml(ok.color)}" onclick="selectKit('${escHtml(ok.tag)}')" title="Перейти к ${escHtml(ok.name)}">${ok.img ? `<img src="${escHtml(ok.img)}" alt="">` : ''}${escHtml(ok.name)}:</span>
                    <span class="hd-dlg-text">&laquo;${escHtml(dl.theirs)}&raquo;</span>
                  </div>
                </div>
              `;
            })
            .join('')}
        </div>
      `
      : '';

    const loreHtml = k.lore
      ? `
        <div class="hs-lore" style="--kc:${escHtml(k.color)}">
          <div class="hs-lore-lbl">Хроника ринга «Интелкория»</div>
          ${String(k.lore)
            .split(/\n\n+/)
            .map((p) => `<p>${escHtml(p)}</p>`)
            .join('')}
          ${
            k.connections && k.connections.length
              ? `
                <div class="hs-links">
                  ${k.connections
                    .map(([otag, rel]) => {
                      const ok = KITS.find((x) => x.tag === otag);
                      const oname = ok ? ok.name : otag;
                      const ocol = ok ? ok.color : 'var(--aura)';
                      return `<button class="hs-link-pill" style="--lc:${escHtml(ocol)}" onclick="selectKit('${escHtml(otag)}')">${ok && ok.img ? `<img class="pill-ava" src="${escHtml(ok.img)}" alt="">` : '<span class="hs-link-dot"></span>'}<span class="hs-link-name">${escHtml(oname)}</span><span class="hs-link-rel">&mdash; ${escHtml(rel)}</span></button>`;
                    })
                    .join('')}
                </div>
              `
              : ''
          }
        </div>
      `
      : '';

    const skillsHtml =
      typeof renderSkillCardHtml === 'function'
        ? k.skills.map((s, si) => renderSkillCardHtml(s, k.color, k.tag + '_' + si)).join('')
        : '';

    return `
      ${buildDossierToolbarHtml(k, idx)}

      <article class="ed-zine ${zineTheme === 'paper' ? 'theme-paper' : ''}" style="--kc:${escHtml(k.color)};--fc:${escHtml(fac.color)}">
        <div class="ed-zine-grid">

          <!-- LEFT EDITORIAL COLUMN -->
          <div class="ed-zine-col ed-zine-left ed-z-col">
            <div class="ed-left-top">
              <div class="ed-left-cell">
                <div class="ed-micro-head">${escHtml(k.roleLabel)}</div>
                <div class="ed-micro-copy">${escHtml(k.title || 'Чемпион арены Интелкория')}</div>
              </div>
              <div class="ed-left-cell">
                <div class="ed-micro-head">КОДЕКС</div>
                <div class="ed-micro-copy">${escHtml(d ? d.codex : 'ДОСЬЕ ЧЕМПИОНА')}</div>
              </div>
            </div>

            <div class="ed-left-portrait-row">
              <div class="ed-closeup-box">
                <div class="ed-closeup-frame">
                  <img src="${escHtml(portraitFallback)}" alt="${escHtml(k.name)} — портрет">
                </div>
                <div class="ed-closeup-meta">
                  <span>RAW ${Number(k.raw || 0).toFixed(1)}</span>
                  <span>UTIL ${Number(k.util || 0).toFixed(1)}</span>
                  <span>${escHtml(k.slots)} СЛ.</span>
                </div>
              </div>
              <div class="ed-vert-rail-cell" aria-hidden="true">
                <span class="ed-vert-rule"></span>
                <span class="ed-vert-text">${escHtml(fac.tag || 'ИНТЕЛКОРИЯ')}</span>
                <span class="ed-vert-rule"></span>
              </div>
            </div>

            <div class="ed-beats-split">
              <div class="ed-beat-col">
                <div class="ed-beat-kicker">&#9889; Пик силы</div>
                <p class="ed-beat-p">${escHtml(d ? d.peak : k.note)}</p>
              </div>
              <div class="ed-beat-col">
                <div class="ed-beat-kicker">&#128293; Цена / Трещина</div>
                <p class="ed-beat-p">${escHtml(d ? d.price : 'Балансируется правилами Кодекса Интелкории.')}</p>
              </div>
            </div>

            ${
              d && d.drive
                ? `
                  <div class="ed-drive-row">
                    <div class="ed-beat-kicker" style="margin-bottom:4px;">&#127919; Настоящий мотив</div>
                    <p class="ed-beat-p">${escHtml(d.drive)}</p>
                  </div>
                `
                : ''
            }

            <div class="ed-left-foot">
              <div class="ed-num-block">
                <div class="ed-big-num ed-z-num">${idxStr}</div>
                <div class="ed-five-ticks" aria-hidden="true">
                  <span></span><span></span><span></span><span></span><span></span>
                </div>
              </div>
              <div aria-hidden="true">${svgStackedCircles(3, 13)}</div>
            </div>
          </div>

          <!-- CENTER HERO INK COLUMN -->
          <div class="ed-zine-col ed-zine-center ed-z-col">
            <div class="ed-center-band">
              ${svgCrosshair()}
              <div class="ed-center-band-text">${escHtml(d && d.vsTag ? d.vsTag : k.note)}</div>
            </div>

            <div class="ed-center-stage">
              ${svgConcentricRings()}
              <div class="ed-ink-splash" aria-hidden="true"></div>
              <div class="ed-ooo-right" aria-hidden="true">${svgStackedCircles(2, 16)}</div>
              <div class="ed-ooo-left" aria-hidden="true">${svgStackedCircles(3, 12)}</div>

              <div class="ed-ink-portrait-frame ed-z-portrait">
                <img src="${escHtml(inkSrc)}" alt="${escHtml(k.name)} — редакционный портрет" data-ed-fb="portrait">
              </div>

              <div class="ed-center-side-caption" aria-hidden="true">ИНТЕЛКОРИЯ // ДОСЬЕ ${idxStr}</div>
            </div>

            <div class="ed-center-foot">
              <div class="ed-zine-stats-row">
                ${k.isPillar ? '<span class="ed-zine-pill accent">&#9733; Столп Тетрархии</span>' : ''}
                ${utagsHtml}
              </div>
              <span class="ed-zine-pill">PBS ${Number(k.total || 0).toFixed(1)}</span>
            </div>
          </div>

          <!-- RIGHT EDITORIAL COLUMN -->
          <div class="ed-zine-col ed-zine-right ed-z-col">
            <div class="ed-right-top">
              <span class="ed-right-kicker">INTELCORIA EDITION // 26.3</span>
              <span class="ed-zine-pill accent">${escHtml(fac.name)}</span>
            </div>

            <div class="ed-right-hero-block">
              <div>
                <div class="ed-right-num ed-z-num">${idxStr}</div>
                <h2 class="ed-right-name">${escHtml(k.name)}</h2>
                <div class="ed-right-title">${escHtml(k.title || k.roleLabel)}</div>
              </div>
              <div class="ed-right-faction-rail" aria-hidden="true">
                <span class="ed-vert-rule"></span>
                <span class="ed-vert-text">${escHtml(fac.name)}</span>
                <span class="ed-vert-rule"></span>
              </div>
            </div>

            <div class="ed-right-quote-row">
              <p class="ed-right-quote">${escHtml(quoteText)}</p>
              <div class="ed-right-quote-foot">
                <button type="button" class="ed-copy-btn" onclick="copyLoreText(${quotePayload}, 'Цитата скопирована ✓')">
                  &#128203; Копировать цитату
                </button>
                ${svgFlowerEmblem()}
              </div>
            </div>

            <div class="ed-scene-wrap">
              <div class="ed-scene-frame">
                <img src="${escHtml(sceneSrc)}" alt="${escHtml(k.name)} — сцена" data-ed-fb="scene">
              </div>
              <div class="ed-scene-caption">
                <span>СЦЕНА // ${escHtml(k.tag.toUpperCase())}</span>
                <span>SECTOR ${idxStr}</span>
              </div>
            </div>

            ${
              d && d.secret
                ? `
                  <div class="ed-right-secret">
                    <div class="hd-secret">
                      <button type="button" class="hd-secret-btn" onclick="toggleSecretNote(this)">
                        <span>&#128274; [ЗАСЕКРЕЧЕНО] ${escHtml(d.secretCode)}</span>
                        <span class="hd-secret-state">Нажми для расшифровки &#9660;</span>
                      </button>
                      <div class="hd-secret-body">${escHtml(d.secret)}</div>
                    </div>
                  </div>
                `
                : ''
            }
          </div>

        </div>
      </article>

      <div class="ed-post-spread" style="--kc:${escHtml(k.color)}">
        ${dialoguesHtml}
        ${loreHtml}
        <div class="hs-note">${escHtml(k.note)}</div>
        <div class="skills-list">${skillsHtml}</div>
      </div>
    `;
  }

  function animatePosterZine(container) {
    if (zineTl) {
      zineTl.kill();
      zineTl = null;
    }
    if (zineOrbitTween) {
      zineOrbitTween.kill();
      zineOrbitTween = null;
    }
    if (prefersReducedMotion() || typeof window.gsap === 'undefined') return;

    const gsap = window.gsap;
    const cols = container.querySelectorAll('.ed-z-col');
    const nums = container.querySelectorAll('.ed-z-num');
    const portrait = container.querySelector('.ed-z-portrait');
    const rings = container.querySelector('.ed-concentric-svg');
    const outerOrbit = container.querySelector('.ed-orbit-outer');

    zineTl = gsap.timeline({ defaults: { ease: 'power3.out' } });
    if (cols.length) {
      zineTl.fromTo(cols, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.46, stagger: 0.06 }, 0);
    }
    if (rings) {
      zineTl.fromTo(rings, { scale: 0.86, opacity: 0 }, { scale: 1, opacity: 1, duration: 0.62 }, 0.05);
    }
    if (portrait) {
      zineTl.fromTo(
        portrait,
        { scale: 0.93, opacity: 0, clipPath: 'inset(10% 0% 0% 0% round 160px 160px 14px 14px)' },
        { scale: 1, opacity: 1, clipPath: 'inset(0% 0% 0% 0% round 160px 160px 14px 14px)', duration: 0.62 },
        0.1
      );
    }
    if (nums.length) {
      zineTl.fromTo(nums, { y: 20, opacity: 0 }, { y: 0, opacity: 1, duration: 0.48, stagger: 0.08 }, 0.12);
    }
    if (outerOrbit) {
      zineOrbitTween = gsap.to(outerOrbit, {
        rotation: 360,
        duration: 58,
        repeat: -1,
        ease: 'none',
        transformOrigin: '50% 50%'
      });
    }
  }

  function installHeroShowcaseOverride() {
    if (typeof window.renderHeroShowcase !== 'function') return;
    origRenderHeroShowcase = window.renderHeroShowcase;

    window.renderHeroShowcase = function editorialRenderHeroShowcase() {
      const container = document.getElementById('heroShowcase');
      if (!container || typeof KITS === 'undefined' || !KITS.length) {
        return origRenderHeroShowcase.apply(this, arguments);
      }

      const curTag = typeof selectedKitTag !== 'undefined' ? selectedKitTag : KITS[0].tag;
      const idx = getKitIndex(curTag);
      const k = KITS[idx] || KITS[0];

      if (dossierMode === 'classic') {
        origRenderHeroShowcase.apply(this, arguments);
        container.insertAdjacentHTML('afterbegin', buildDossierToolbarHtml(k, idx));
        bindDossierToolbarEvents(container);
        return;
      }

      container.innerHTML = renderEditorialPosterZine(k, idx);
      const fac = getFactionSafe(k.tag);
      const sceneFb = getSceneFallback(fac.id);
      attachSafeFallback(container.querySelector('img[data-ed-fb="portrait"]'), k.img || sceneFb);
      attachSafeFallback(container.querySelector('img[data-ed-fb="scene"]'), sceneFb);
      bindDossierToolbarEvents(container);
      animatePosterZine(container);
    };
  }

  // =========================================================================
  // C. INTERACTIVE FULL-SCREEN HYPERFRAMES GSAP REEL MODAL
  // =========================================================================
  function ensureReelModal() {
    let modal = document.getElementById('edReelModal');
    if (modal) return modal;

    const pillars = [
      { num: '01', name: 'СИДЕРОС', role: 'Четыре Силы • Ядро Токамака', color: '#f97316', img: 'assets/lore/chap_1_rift.jpg' },
      { num: '02', name: 'АГАСЬЯ', role: 'Ось Баланса • Пробуждение', color: '#fb7185', img: 'assets/lore/chap_3_agasya.jpg' },
      { num: '03', name: 'АБИЛИЕР', role: 'Архитектор Кодекса • Тишина', color: '#818cf8', img: 'assets/lore/chap_4_abilier.jpg' },
      { num: '04', name: 'КАСТЕР', role: 'Хранитель Памяти • 12 Эпох', color: '#38bdf8', img: 'assets/lore/chap_5_caster.jpg' }
    ];

    const factions =
      typeof LORE_FACTIONS !== 'undefined' && LORE_FACTIONS.length
        ? LORE_FACTIONS
        : [];

    const kitsList = typeof KITS !== 'undefined' && Array.isArray(KITS) ? KITS : [];

    modal = document.createElement('div');
    modal.id = 'edReelModal';
    modal.className = 'ed-reel-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Intelcoria HyperFrames Motion Showcase');

    modal.innerHTML = `
      <div class="ed-reel-shell">
        <div class="ed-reel-header">
          <span>HYPERFRAMES MOTION SHOWCASE // INTELCORIA 26.3</span>
          <div style="display:flex;align-items:center;gap:10px;">
            <a href="hyperframes-reel/index.html" target="_blank" rel="noopener" class="ed-reel-close" style="text-decoration:none;">&#8599; Standalone Reel</a>
            <button type="button" class="ed-reel-close" id="edReelCloseBtn">&#10005; Закрыть</button>
          </div>
        </div>

        <div class="ed-reel-stage" id="edReelStage">
          <!-- SCENE 1: 0.0s - 4.5s -->
          <div class="ed-reel-scene" id="edReelS1">
            <div class="ed-rs1-bg"></div>
            <svg class="ed-rs1-rings" viewBox="0 0 400 400" fill="none" aria-hidden="true">
              <circle cx="200" cy="200" r="185" stroke="#818cf8" stroke-width="1" stroke-dasharray="6 8"/>
              <circle cx="200" cy="200" r="142" stroke="#38bdf8" stroke-width="1.2"/>
              <circle cx="200" cy="200" r="95" stroke="#fb7185" stroke-width="0.9" stroke-dasharray="3 6"/>
            </svg>
            <div class="ed-rs1-content">
              <div class="ed-rs1-kicker ed-r1-el">ARCHIVE EDITION // MC 26.3 // 01 — 17</div>
              <h2 class="ed-rs1-title ed-r1-el">ИНТЕЛКОРИЯ</h2>
              <div class="ed-rs1-sub ed-r1-el">Четыре Столпа &bull; Четыре Фракции &bull; Семнадцать Чемпионов</div>
            </div>
          </div>

          <!-- SCENE 2: 4.5s - 9.5s -->
          <div class="ed-reel-scene" id="edReelS2">
            <div class="ed-rs-sec-head ed-r2-head">
              <span class="ed-rs-sec-title">ЧЕТЫРЕ СТОЛПА ТЕТРАРХИИ</span>
              <span class="ed-rs-sec-tag">SCENE 02 // 04.5S — 09.5S</span>
            </div>
            <div class="ed-rs-grid-4">
              ${pillars
                .map(
                  (p) => `
                    <div class="ed-rs-card ed-r2-card" style="--rc:${p.color}">
                      <img src="${p.img}" alt="${escHtml(p.name)}">
                      <div class="ed-rs-card-inner">
                        <div class="ed-rs-card-num">ПРОТОКОЛ ${p.num}</div>
                        <div class="ed-rs-card-title">${escHtml(p.name)}</div>
                        <div class="ed-rs-card-desc">${escHtml(p.role)}</div>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>

          <!-- SCENE 3: 9.5s - 14.0s -->
          <div class="ed-reel-scene" id="edReelS3">
            <div class="ed-rs-sec-head ed-r3-head">
              <span class="ed-rs-sec-title">ЧЕТЫРЕ ФРАКЦИИ АРЕНЫ</span>
              <span class="ed-rs-sec-tag">SCENE 03 // 09.5S — 14.0S</span>
            </div>
            <div class="ed-rs-grid-4">
              ${factions
                .map(
                  (f, fi) => `
                    <div class="ed-rs-card ed-r3-card" style="--rc:${escHtml(f.color)}">
                      <img src="${escHtml(getSceneFallback(f.id))}" alt="${escHtml(f.name)}">
                      <div class="ed-rs-card-inner">
                        <div class="ed-rs-card-num">${pad2(fi + 1)} // ${escHtml(f.tag)}</div>
                        <div class="ed-rs-card-title">${escHtml(f.name)}</div>
                        <div class="ed-rs-card-desc">${escHtml(f.motto)}</div>
                      </div>
                    </div>
                  `
                )
                .join('')}
            </div>
          </div>

          <!-- SCENE 4: 14.0s - 18.0s -->
          <div class="ed-reel-scene" id="edReelS4">
            <div class="ed-rs-sec-head ed-r4-head">
              <span class="ed-rs-sec-title">17 ЧЕМПИОНОВ ИНТЕЛКОРИИ</span>
              <span class="ed-rs-sec-tag">НАЖМИ НА ЛЮБОГО ДЛЯ ДОСЬЕ</span>
            </div>
            <div class="ed-rs-roster">
              ${kitsList
                .map(
                  (k, ki) => `
                    <button type="button" class="ed-rs-champ ed-r4-card" style="--rc:${escHtml(k.color)}" data-ed-reel-kit="${escHtml(k.tag)}">
                      ${k.img ? `<img src="${escHtml(k.img)}" alt="${escHtml(k.name)}">` : ''}
                      <div style="min-width:0;">
                        <div class="ed-rs-champ-idx">${pad2(ki + 1)} &middot; ${escHtml(k.tier || 'A')}</div>
                        <div class="ed-rs-champ-name">${escHtml(k.name)}</div>
                      </div>
                    </button>
                  `
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="ed-reel-controls">
          <button type="button" class="ed-reel-play" id="edReelPlayBtn">&#10074;&#10074; Пауза</button>
          <input type="range" class="ed-reel-range" id="edReelRange" min="0" max="${REEL_DURATION}" step="0.05" value="0" aria-label="Таймлайн ролика">
          <span class="ed-reel-time" id="edReelTime">00.0s / 18.0s</span>
          <div class="ed-reel-jumps">
            <button type="button" class="ed-reel-jump" data-ed-jump="0">01 Интро</button>
            <button type="button" class="ed-reel-jump" data-ed-jump="4.6">02 Столпы</button>
            <button type="button" class="ed-reel-jump" data-ed-jump="9.6">03 Фракции</button>
            <button type="button" class="ed-reel-jump" data-ed-jump="14.2">04 Чемпионы</button>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    // Bind modal controls
    modal.querySelector('#edReelCloseBtn').addEventListener('click', closeHyperFramesReel);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeHyperFramesReel();
    });
    modal.querySelector('#edReelPlayBtn').addEventListener('click', toggleReelPlay);

    const range = modal.querySelector('#edReelRange');
    range.addEventListener('input', () => {
      setReelTime(parseFloat(range.value) || 0);
    });

    modal.querySelectorAll('[data-ed-jump]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setReelTime(parseFloat(btn.getAttribute('data-ed-jump')) || 0);
      });
    });

    modal.querySelectorAll('[data-ed-reel-kit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-ed-reel-kit');
        closeHyperFramesReel();
        if (typeof goView === 'function') goView('kits');
        if (typeof selectKit === 'function') selectKit(tag);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeHyperFramesReel();
      }
    });

    buildReelTimeline(modal);
    return modal;
  }

  function buildReelTimeline(modal) {
    if (typeof window.gsap === 'undefined') return;
    if (reelTl) {
      reelTl.kill();
      reelTl = null;
    }
    const gsap = window.gsap;
    const s1 = modal.querySelector('#edReelS1');
    const s2 = modal.querySelector('#edReelS2');
    const s3 = modal.querySelector('#edReelS3');
    const s4 = modal.querySelector('#edReelS4');

    reelTl = gsap.timeline({ paused: true });

    // Scene 1: 0.0 -> 4.5
    reelTl
      .set([s1, s2, s3, s4], { opacity: 0 }, 0)
      .to(s1, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 0)
      .fromTo(modal.querySelectorAll('.ed-r1-el'), { y: 26, opacity: 0 }, { y: 0, opacity: 1, duration: 0.75, stagger: 0.16, ease: 'power3.out' }, 0.15)
      .fromTo(modal.querySelector('.ed-rs1-rings'), { scale: 0.72, rotation: -24, opacity: 0 }, { scale: 1.05, rotation: 36, opacity: 0.38, duration: 4.0, ease: 'none' }, 0.1)
      .to(s1, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 4.1);

    // Scene 2: 4.5 -> 9.5
    reelTl
      .to(s2, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 4.45)
      .fromTo(modal.querySelector('.ed-r2-head'), { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, 4.55)
      .fromTo(modal.querySelectorAll('.ed-r2-card'), { y: 30, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.65, stagger: 0.12, ease: 'power3.out' }, 4.75)
      .to(s2, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 9.1);

    // Scene 3: 9.5 -> 14.0
    reelTl
      .to(s3, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 9.45)
      .fromTo(modal.querySelector('.ed-r3-head'), { y: -16, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, 9.55)
      .fromTo(modal.querySelectorAll('.ed-r3-card'), { y: 28, opacity: 0, scale: 0.94 }, { y: 0, opacity: 1, scale: 1, duration: 0.62, stagger: 0.11, ease: 'power3.out' }, 9.75)
      .to(s3, { opacity: 0, duration: 0.4, ease: 'power2.in' }, 13.6);

    // Scene 4: 14.0 -> 18.0
    reelTl
      .to(s4, { opacity: 1, duration: 0.35, ease: 'power2.out' }, 13.95)
      .fromTo(modal.querySelector('.ed-r4-head'), { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: 0.45, ease: 'power2.out' }, 14.05)
      .fromTo(modal.querySelectorAll('.ed-r4-card'), { y: 18, opacity: 0, scale: 0.92 }, { y: 0, opacity: 1, scale: 1, duration: 0.45, stagger: 0.045, ease: 'power2.out' }, 14.2)
      .to({}, { duration: 0.01 }, REEL_DURATION);
  }

  function updateReelUI(t) {
    const modal = document.getElementById('edReelModal');
    if (!modal) return;
    const range = modal.querySelector('#edReelRange');
    const timeEl = modal.querySelector('#edReelTime');
    if (range) range.value = t.toFixed(2);
    if (timeEl) timeEl.textContent = `${t.toFixed(1).padStart(4, '0')}s / ${REEL_DURATION.toFixed(1)}s`;

    const activeSceneIdx = t < 4.5 ? 0 : t < 9.5 ? 1 : t < 14.0 ? 2 : 3;
    modal.querySelectorAll('.ed-reel-scene').forEach((sc, i) => {
      sc.classList.toggle('is-active', i === activeSceneIdx);
      if (!reelTl) {
        sc.style.opacity = i === activeSceneIdx ? '1' : '0';
      }
    });
    modal.querySelectorAll('.ed-reel-jump').forEach((btn, i) => {
      btn.classList.toggle('active', i === activeSceneIdx);
    });
  }

  function setReelTime(t) {
    reelTime = Math.max(0, Math.min(REEL_DURATION, t));
    if (reelTl) {
      reelTl.time(reelTime);
    }
    updateReelUI(reelTime);
  }

  function reelTick(ts) {
    if (!reelPlaying) return;
    if (!reelLastTs) reelLastTs = ts;
    const dt = Math.min(0.1, (ts - reelLastTs) / 1000);
    reelLastTs = ts;
    let next = reelTime + dt;
    if (next >= REEL_DURATION) next = 0;
    setReelTime(next);
    reelRafId = window.requestAnimationFrame(reelTick);
  }

  function setReelPlaying(play) {
    reelPlaying = play;
    const btn = document.getElementById('edReelPlayBtn');
    if (btn) btn.innerHTML = play ? '&#10074;&#10074; Пауза' : '&#9654; Играть';
    if (reelRafId) {
      window.cancelAnimationFrame(reelRafId);
      reelRafId = null;
    }
    if (play) {
      reelLastTs = 0;
      reelRafId = window.requestAnimationFrame(reelTick);
    }
  }

  function toggleReelPlay() {
    setReelPlaying(!reelPlaying);
  }

  function openHyperFramesReel() {
    const modal = ensureReelModal();
    modal.classList.add('open');
    document.body.classList.add('modal-open');
    setReelTime(0);
    setReelPlaying(true);
  }

  function closeHyperFramesReel() {
    const modal = document.getElementById('edReelModal');
    if (modal) modal.classList.remove('open');
    document.body.classList.remove('modal-open');
    setReelPlaying(false);
  }

  // =========================================================================
  // BOOTSTRAP
  // =========================================================================
  function initEditorialOverhaul() {
    dossierMode = safeGetStorage(STORAGE_MODE_KEY, 'poster');
    zineTheme = safeGetStorage(STORAGE_THEME_KEY, 'obsidian');

    mountSidebarLaunchButton();
    mountEditorialHeroStage();
    installHeroShowcaseOverride();

    // Re-render current hero showcase immediately in poster-zine mode
    if (typeof window.renderHeroShowcase === 'function') {
      window.renderHeroShowcase();
    }

    // Expose safe public hooks
    window.IntelcoriaEditorial = {
      openReel: openHyperFramesReel,
      closeReel: closeHyperFramesReel,
      setTheme(theme) {
        zineTheme = theme === 'paper' ? 'paper' : 'obsidian';
        safeSetStorage(STORAGE_THEME_KEY, zineTheme);
        if (typeof window.renderHeroShowcase === 'function') window.renderHeroShowcase();
      },
      setMode(mode) {
        dossierMode = mode === 'classic' ? 'classic' : 'poster';
        safeSetStorage(STORAGE_MODE_KEY, dossierMode);
        if (typeof window.renderHeroShowcase === 'function') window.renderHeroShowcase();
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initEditorialOverhaul);
  } else {
    initEditorialOverhaul();
  }
})();

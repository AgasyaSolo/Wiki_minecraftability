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
  const STORAGE_SFX_KEY = 'intelcoria_sfx_v1';

  let dossierMode = 'poster'; // 'poster' | 'classic'
  let zineTheme = 'obsidian'; // 'obsidian' | 'paper'
  let heroStageIdx = 0;
  let origRenderHeroShowcase = null;
  let origRenderCompareView = null;

  // =========================================================================
  // 0. WEB AUDIO API PROCEDURAL SFX (window.IntelcoriaSFX) — WAVE 3 LOUD/RICH
  // =========================================================================
  const IntelcoriaSFX = (function createSFXEngine() {
    let ctx = null;
    let masterComp = null;
    let enabled = safeGetStorage(STORAGE_SFX_KEY, 'on') !== 'off';
    const lastPlayed = Object.create(null);

    function ensureContext() {
      if (typeof window === 'undefined') return null;
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      if (!ctx) {
        try {
          ctx = new AudioCtx();
          masterComp = ctx.createDynamicsCompressor();
          masterComp.threshold.setValueAtTime(-10, ctx.currentTime);
          masterComp.knee.setValueAtTime(12, ctx.currentTime);
          masterComp.ratio.setValueAtTime(6, ctx.currentTime);
          masterComp.connect(ctx.destination);
        } catch (_) {
          return null;
        }
      }
      if (ctx.state === 'suspended') {
        ctx.resume().catch(() => {});
      }
      return ctx;
    }

    // Reliably unlock AudioContext on first user gesture anywhere on page
    function unlockOnGesture() {
      ensureContext();
    }
    if (typeof document !== 'undefined') {
      ['pointerdown', 'click', 'keydown'].forEach((evt) => {
        document.addEventListener(evt, unlockOnGesture, { once: true, passive: true });
      });
    }

    // --- Wave 4 synthesis helpers (shared by champion-signature cues) ---
    function tone(c, out, type, f0, f1, st, dur, vol, lpFreq) {
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(f0, st);
      if (f1 && f1 !== f0) osc.frequency.exponentialRampToValueAtTime(f1, st + dur);
      gain.gain.setValueAtTime(0.001, st);
      gain.gain.linearRampToValueAtTime(vol, st + Math.min(0.012, dur / 4));
      gain.gain.exponentialRampToValueAtTime(0.001, st + dur);
      if (lpFreq) {
        const lp = c.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(lpFreq, st);
        osc.connect(lp);
        lp.connect(gain);
      } else {
        osc.connect(gain);
      }
      gain.connect(out);
      osc.start(st);
      osc.stop(st + dur + 0.03);
    }

    function noise(c, out, st, dur, freq, q, vol, ftype) {
      const len = Math.max(1, Math.floor(c.sampleRate * dur));
      const buf = c.createBuffer(1, len, c.sampleRate);
      const ch = buf.getChannelData(0);
      for (let i = 0; i < len; i++) ch[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = c.createBufferSource();
      src.buffer = buf;
      const f = c.createBiquadFilter();
      f.type = ftype || 'bandpass';
      f.frequency.setValueAtTime(freq, st);
      f.Q.setValueAtTime(q || 1, st);
      const g = c.createGain();
      g.gain.setValueAtTime(vol, st);
      g.gain.exponentialRampToValueAtTime(0.001, st + dur);
      src.connect(f);
      f.connect(g);
      g.connect(out);
      src.start(st);
      src.stop(st + dur + 0.02);
    }

    function play(kind) {
      if (!enabled) return;
      if (kind === 'clockwork') kind = 'ruben';
      const nowMs = Date.now();
      if (lastPlayed[kind] && nowMs - lastPlayed[kind] < 95) return;
      lastPlayed[kind] = nowMs;

      const c = ensureContext();
      if (!c) return;
      const out = masterComp || c.destination;
      const t = c.currentTime;

      try {
        if (kind === 'click') {
          // Crisp layered metallic switch tick (audible 0.24)
          const osc1 = c.createOscillator();
          const osc2 = c.createOscillator();
          const gain = c.createGain();
          osc1.type = 'triangle';
          osc2.type = 'sine';
          osc1.frequency.setValueAtTime(1680, t);
          osc1.frequency.exponentialRampToValueAtTime(480, t + 0.055);
          osc2.frequency.setValueAtTime(840, t);
          osc2.frequency.exponentialRampToValueAtTime(240, t + 0.06);
          gain.gain.setValueAtTime(0.24, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
          osc1.connect(gain);
          osc2.connect(gain);
          gain.connect(out);
          osc1.start(t);
          osc2.start(t);
          osc1.stop(t + 0.08);
          osc2.stop(t + 0.08);
        } else if (kind === 'decrypt') {
          // Mechanical lock + lush rising crystalline triad (0.25)
          const notes = [587.33, 880, 1174.66, 1760];
          notes.forEach((freq, i) => {
            const osc = c.createOscillator();
            const gain = c.createGain();
            osc.type = i === 0 ? 'triangle' : 'sine';
            const st = t + i * 0.055;
            osc.frequency.setValueAtTime(freq, st);
            gain.gain.setValueAtTime(0.001, st);
            gain.gain.linearRampToValueAtTime(i === 3 ? 0.18 : 0.24, st + 0.014);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
            osc.connect(gain);
            gain.connect(out);
            osc.start(st);
            osc.stop(st + 0.36);
          });
        } else if (kind === 'duel') {
          // Deep resonant sub-bass impact + brassy mid punch (0.30)
          const sub = c.createOscillator();
          const punch = c.createOscillator();
          const gSub = c.createGain();
          const gPunch = c.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(132, t);
          sub.frequency.exponentialRampToValueAtTime(36, t + 0.34);
          gSub.gain.setValueAtTime(0.32, t);
          gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.38);
          sub.connect(gSub);
          gSub.connect(out);

          punch.type = 'sawtooth';
          const lp = c.createBiquadFilter();
          lp.type = 'lowpass';
          lp.frequency.setValueAtTime(720, t);
          lp.frequency.exponentialRampToValueAtTime(140, t + 0.18);
          punch.frequency.setValueAtTime(220, t);
          punch.frequency.exponentialRampToValueAtTime(68, t + 0.18);
          gPunch.gain.setValueAtTime(0.18, t);
          gPunch.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
          punch.connect(lp);
          lp.connect(gPunch);
          gPunch.connect(out);

          sub.start(t);
          punch.start(t);
          sub.stop(t + 0.4);
          punch.stop(t + 0.24);
        } else if (kind === 'impact') {
          // Heavy cinematic Domain Clash / Combat HUD slam (0.32)
          const sub = c.createOscillator();
          const gSub = c.createGain();
          sub.type = 'sine';
          sub.frequency.setValueAtTime(160, t);
          sub.frequency.exponentialRampToValueAtTime(28, t + 0.42);
          gSub.gain.setValueAtTime(0.32, t);
          gSub.gain.exponentialRampToValueAtTime(0.001, t + 0.46);
          sub.connect(gSub);
          gSub.connect(out);
          sub.start(t);
          sub.stop(t + 0.48);

          const bufLen = Math.floor(c.sampleRate * 0.16);
          const buf = c.createBuffer(1, bufLen, c.sampleRate);
          const ch = buf.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            ch[i] = (Math.sin(i * 0.19) + Math.cos(i * 0.43)) * 0.5 * (1 - i / bufLen);
          }
          const src = c.createBufferSource();
          src.buffer = buf;
          const bp = c.createBiquadFilter();
          bp.type = 'bandpass';
          bp.frequency.setValueAtTime(980, t);
          bp.Q.setValueAtTime(1.4, t);
          const gN = c.createGain();
          gN.gain.setValueAtTime(0.24, t);
          gN.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
          src.connect(bp);
          bp.connect(gN);
          gN.connect(out);
          src.start(t);
          src.stop(t + 0.18);
        } else if (kind === 'bubble') {
          // Alchemy cauldron resonant liquid bubble double-pop (0.26)
          [0, 0.095].forEach((offset, idx) => {
            const osc = c.createOscillator();
            const gain = c.createGain();
            const st = t + offset;
            osc.type = 'sine';
            const f0 = idx === 0 ? 310 : 420;
            const f1 = idx === 0 ? 780 : 1040;
            osc.frequency.setValueAtTime(f0, st);
            osc.frequency.exponentialRampToValueAtTime(f1, st + 0.085);
            gain.gain.setValueAtTime(0.001, st);
            gain.gain.linearRampToValueAtTime(idx === 0 ? 0.26 : 0.2, st + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.11);
            osc.connect(gain);
            gain.connect(out);
            osc.start(st);
            osc.stop(st + 0.12);
          });
        } else if (kind === 'ruben') {
          // Crisp double clockwork escapement tick-tock + chime overtone (0.26)
          [0, 0.095].forEach((offset, idx) => {
            const osc = c.createOscillator();
            const bell = c.createOscillator();
            const gain = c.createGain();
            const st = t + offset;
            osc.type = 'square';
            bell.type = 'sine';
            osc.frequency.setValueAtTime(idx === 0 ? 2100 : 1620, st);
            osc.frequency.exponentialRampToValueAtTime(540, st + 0.032);
            bell.frequency.setValueAtTime(idx === 0 ? 1318.5 : 1046.5, st);
            gain.gain.setValueAtTime(0.24, st);
            gain.gain.exponentialRampToValueAtTime(0.001, st + 0.09);
            osc.connect(gain);
            bell.connect(gain);
            gain.connect(out);
            osc.start(st);
            bell.start(st);
            osc.stop(st + 0.1);
            bell.stop(st + 0.1);
          });
        } else if (kind === 'glitch') {
          // Crisp filtered digital noise burst + bit-stepped square chirp (0.28)
          const bufLen = Math.floor(c.sampleRate * 0.14);
          const buffer = c.createBuffer(1, bufLen, c.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufLen; i++) {
            data[i] = (i % 6 < 3 ? 1 : -1) * (Math.sin(i * 0.37) * 0.85);
          }
          const src = c.createBufferSource();
          src.buffer = buffer;
          const filter = c.createBiquadFilter();
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(2100, t);
          filter.Q.setValueAtTime(2.0, t);
          const gain = c.createGain();
          gain.gain.setValueAtTime(0.28, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
          src.connect(filter);
          filter.connect(gain);
          gain.connect(out);
          src.start(t);
          src.stop(t + 0.15);
        } else if (kind === 'tokamak') {
          // Magnetic plasma swell (Sideros)
          tone(c, out, 'sawtooth', 70, 380, t, 0.6, 0.16, 1400);
          tone(c, out, 'sine', 140, 760, t, 0.6, 0.24);
          tone(c, out, 'triangle', 280, 1520, t + 0.05, 0.5, 0.1);
          noise(c, out, t + 0.4, 0.18, 1800, 1.2, 0.14, 'bandpass');
        } else if (kind === 'katana') {
          // Sharp metallic blade ring (Bleach, Avoidance)
          noise(c, out, t, 0.07, 6200, 1.0, 0.26, 'highpass');
          tone(c, out, 'sine', 2637, 2560, t, 0.55, 0.2);
          tone(c, out, 'sine', 3951, 3900, t + 0.01, 0.42, 0.12);
        } else if (kind === 'frost') {
          // Crystalline high chime (Freezer)
          [2093, 2637, 3136, 4186].forEach((f, i) => tone(c, out, 'sine', f, f, t + i * 0.045, 0.55, 0.14));
        } else if (kind === 'void') {
          // Deep gravity pitch-drop (Baryon, Gojo)
          tone(c, out, 'sine', 240, 26, t, 0.75, 0.32);
          tone(c, out, 'triangle', 480, 52, t, 0.62, 0.12, 900);
        } else if (kind === 'coin') {
          // Bright metallic coin flip ping (Gambler)
          tone(c, out, 'square', 1568, 1568, t, 0.05, 0.1);
          tone(c, out, 'sine', 2349, 2349, t + 0.06, 0.5, 0.2);
          tone(c, out, 'sine', 3136, 3136, t + 0.06, 0.4, 0.12);
        } else if (kind === 'spark') {
          // Snappy electric zap (Zipper)
          noise(c, out, t, 0.1, 3500, 1.6, 0.26, 'bandpass');
          tone(c, out, 'sawtooth', 1900, 180, t, 0.13, 0.16, 5000);
        } else if (kind === 'spore') {
          // Low organic bioluminescent pulse (Prion)
          tone(c, out, 'sine', 96, 58, t, 0.55, 0.3);
          tone(c, out, 'sine', 192, 120, t + 0.08, 0.4, 0.1);
          tone(c, out, 'sine', 288, 190, t + 0.16, 0.35, 0.06);
        } else if (kind === 'chains') {
          // Heavy metallic clank (Darker, Abilier)
          noise(c, out, t, 0.13, 1400, 4, 0.26, 'bandpass');
          tone(c, out, 'square', 320, 170, t, 0.12, 0.1);
          noise(c, out, t + 0.1, 0.11, 1100, 4, 0.2, 'bandpass');
          tone(c, out, 'square', 260, 140, t + 0.1, 0.1, 0.08);
        } else if (kind === 'bsod') {
          // Retro error chord + static shatter (Glitch)
          [440, 466.16, 622.25].forEach((f) => tone(c, out, 'square', f, f, t, 0.28, 0.09));
          noise(c, out, t + 0.22, 0.2, 2400, 1.8, 0.26, 'bandpass');
          tone(c, out, 'square', 880, 110, t + 0.22, 0.18, 0.1);
        } else if (kind === 'blood') {
          // Dark velvet cello/bass thrum (Baron, Yuji)
          tone(c, out, 'sawtooth', 98, 92, t, 0.75, 0.16, 520);
          tone(c, out, 'sawtooth', 147, 140, t + 0.02, 0.7, 0.1, 480);
          tone(c, out, 'sine', 49, 46, t, 0.8, 0.22);
        } else if (kind === 'balance') {
          // Harmonic twin-tone bell (Agasya, Caster)
          tone(c, out, 'sine', 523.25, 523.25, t, 0.8, 0.2);
          tone(c, out, 'sine', 783.99, 783.99, t + 0.03, 0.75, 0.16);
          tone(c, out, 'sine', 1046.5, 1046.5, t + 0.09, 0.6, 0.1);
        }
      } catch (_) {
        // never throw on audio restrictions
      }
    }

    function syncButtonUI() {
      const btn = document.getElementById('edSfxToggleBtn');
      if (!btn) return;
      btn.classList.toggle('is-muted', !enabled);
      btn.innerHTML = enabled ? '&#128266; Звук' : '&#128263;';
      btn.title = enabled ? 'Выключить процедурные звуки' : 'Включить процедурные звуки';
    }

    return {
      play,
      isEnabled: () => enabled,
      setEnabled(v) {
        enabled = Boolean(v);
        safeSetStorage(STORAGE_SFX_KEY, enabled ? 'on' : 'off');
        syncButtonUI();
        if (enabled) play('decrypt');
      },
      toggle() {
        this.setEnabled(!enabled);
      },
      syncButtonUI
    };
  })();

  window.IntelcoriaSFX = IntelcoriaSFX;

  const HERO_SIGNATURE_SFX = {
    sideros: 'tokamak',
    ruben: 'ruben',
    bleach: 'katana',
    avoidance: 'katana',
    freezer: 'frost',
    baryon: 'void',
    gojo: 'void',
    gambler: 'coin',
    zipper: 'spark',
    prion: 'spore',
    darker: 'chains',
    abilier: 'chains',
    glitch: 'bsod',
    baron: 'blood',
    yuji: 'blood',
    agasya: 'balance',
    caster: 'balance'
  };

  function playHeroSound(tag) {
    IntelcoriaSFX.play(HERO_SIGNATURE_SFX[tag] || 'click');
  }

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
    if (!scroll || document.getElementById('edSbTools')) return;
    const wrap = document.createElement('div');
    wrap.id = 'edSbTools';
    wrap.className = 'ed-sb-tools';

    const btn = document.createElement('button');
    btn.type = 'button';
    btn.id = 'edSbReelLaunch';
    btn.className = 'ed-sb-launch';
    btn.innerHTML = `
      <span style="display:inline-flex;align-items:center;gap:7px;">
        <span class="ed-sb-launch-dot"></span>
        <span>&#9654; Reel</span>
      </span>
      <span style="opacity:0.65;">18s</span>
    `;
    btn.addEventListener('click', () => {
      IntelcoriaSFX.play('duel');
      openHyperFramesReel();
    });

    const sfxBtn = document.createElement('button');
    sfxBtn.type = 'button';
    sfxBtn.id = 'edSfxToggleBtn';
    sfxBtn.className = 'ed-sfx-btn';
    sfxBtn.addEventListener('click', () => IntelcoriaSFX.toggle());

    wrap.appendChild(btn);
    wrap.appendChild(sfxBtn);

    const firstLbl = scroll.querySelector('.sb-group-lbl');
    if (firstLbl && firstLbl.parentNode) {
      firstLbl.parentNode.insertBefore(wrap, firstLbl);
    } else {
      scroll.prepend(wrap);
    }
    IntelcoriaSFX.syncButtonUI();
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
      <div class="ed-hero-watermark" aria-hidden="true">${escHtml(k.name)}</div>
      <div class="ed-hero-grain" aria-hidden="true"></div>
      <div class="ed-hero-main">
        <div class="ed-hero-topbar">
          <span style="display:inline-flex;align-items:center;gap:10px;">
            <span class="ed-brutal-badge">NEW // 26.3</span>
            <span>INTELCORIA // ТЕТРАРХИЯ</span>
          </span>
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
                <span>Кинотеатр Reel</span>
              </button>
              <button type="button" class="ed-short-btn" data-ed-open-short="1" title="Открыть 6 вертикальных 9:16 роликов">
                <span>&#128241;</span>
                <span>9:16 Shorts</span>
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
      reelBtn.addEventListener('click', () => {
        IntelcoriaSFX.play('duel');
        openHyperFramesTheater('trailer');
      });
    }

    const shortBtn = stage.querySelector('[data-ed-open-short]');
    if (shortBtn) {
      shortBtn.addEventListener('click', () => {
        IntelcoriaSFX.play('ruben');
        openHyperFramesTheater('shorts', 'sideros-ruben');
      });
    }

    stage.querySelectorAll('[data-ed-stage-step]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const step = Number(btn.getAttribute('data-ed-stage-step')) || 1;
        heroStageIdx += step;
        const nextK = KITS[((heroStageIdx % KITS.length) + KITS.length) % KITS.length];
        if (nextK) playHeroSound(nextK.tag);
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
          if (KITS[nextIdx]) playHeroSound(KITS[nextIdx].tag);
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
          <button type="button" class="ed-hero-reel-cta" data-ed-hero-reel="${escHtml(k.tag)}">&#9654; Смотреть Reel (10с)</button>
          ${dossierMode === 'poster' ? `<button type="button" class="ed-export-btn" data-ed-export-png="${escHtml(k.tag)}">&#128229; PNG</button>` : ''}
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

    container.querySelectorAll('[data-ed-hero-reel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-ed-hero-reel');
        openHeroReel(tag);
      });
    });

    container.querySelectorAll('[data-ed-export-png]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-ed-export-png');
        exportPosterPng(tag, btn);
      });
    });

    // Inline Personal Hero Reel Mini-Card controls
    const inlineCard = container.querySelector('.ed-hero-reel-card');
    if (inlineCard) {
      const hTag = inlineCard.getAttribute('data-ed-hrc-tag');
      const hStage = inlineCard.querySelector('.ed-hrc-stage');
      const playInlineBtn = inlineCard.querySelector('[data-ed-hrc-play]');
      const stopInlineBtn = inlineCard.querySelector('[data-ed-hrc-stop]');
      const fsBtn = inlineCard.querySelector('[data-ed-hrc-fs]');
      const origStageHtml = hStage ? hStage.innerHTML : '';

      const startInline = () => {
        if (!hStage || hStage.dataset.playing === '1') return;
        IntelcoriaSFX.play('duel');
        hStage.dataset.playing = '1';
        hStage.innerHTML = `<iframe class="ed-hrc-iframe" src="hyperframes-reel/hero.html?tag=${encodeURIComponent(hTag)}&autoplay=1" allow="autoplay" allowfullscreen title="HyperFrames Reel ${escHtml(hTag)}"></iframe>`;
        if (stopInlineBtn) stopInlineBtn.classList.remove('hidden');
      };

      const stopInline = () => {
        if (!hStage) return;
        hStage.dataset.playing = '0';
        hStage.innerHTML = origStageHtml;
        const k = KITS.find((x) => x.tag === hTag);
        if (k) {
          attachSafeFallback(hStage.querySelector('img[data-ed-fb="hrc-scene"]'), getSceneFallback(getFactionSafe(k.tag).id));
        }
        if (stopInlineBtn) stopInlineBtn.classList.add('hidden');
      };

      if (hStage) hStage.addEventListener('click', startInline);
      if (playInlineBtn) playInlineBtn.addEventListener('click', startInline);
      if (stopInlineBtn) stopInlineBtn.addEventListener('click', stopInline);
      if (fsBtn) fsBtn.addEventListener('click', () => openHeroReel(hTag));
    }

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

    bindCodexEvents(container);
  }

  // =========================================================================
  // COMBAT CODEX & RELATIONS HELPERS (below .ed-inline-reel on #view-kits)
  // =========================================================================
  function classifyCodexSlot(slot, cd, stats) {
    const sl = String(slot || '');
    const cdStr = String(cd || '');
    const stStr = String(stats || '');
    if (/пробужд/i.test(sl)) {
      return { kind: 'awake', sub: 'AWAKE', badge: 'Пробуждение', crimson: true };
    }
    if (/пассив/i.test(sl)) {
      return { kind: 'passive', sub: 'PASS', badge: 'Пассивка', crimson: false };
    }
    if (/^s5$/i.test(sl.trim()) || /^120\s*с/i.test(cdStr.trim()) || /домен/i.test(stStr)) {
      return { kind: 'ult', sub: 'ULT', badge: 'Ульта', crimson: true };
    }
    return { kind: 'active', sub: '', badge: 'Активный', crimson: false };
  }

  function parseCodexBranches(desc, stats, cd) {
    const text = String(desc || '');
    const altarMatch = text.match(/Ветки Алтаря:\s*([\s\S]+?)$/i);
    if (altarMatch) {
      const rawBody = altarMatch[1].replace(/\.\s*$/, '').trim();
      const items = rawBody.split(/\s*;\s*/).map((x) => x.trim()).filter(Boolean);
      const branchA = [];
      const branchB = [];
      items.forEach((it) => {
        if (/ур\.\s*\d+\s*[АA](?!\p{L})/iu.test(it)) branchA.push(it);
        else if (/ур\.\s*\d+\s*[БB](?!\p{L})/iu.test(it)) branchB.push(it);
        else branchA.push(it);
      });
      const cleanDesc = text.replace(altarMatch[0], '').trim();
      if (branchA.length && branchB.length) {
        return { kind: 'ab', labelA: 'Ветка A', labelB: 'Ветка B', listA: branchA, listB: branchB, cleanDesc };
      }
      if (branchA.length) {
        return {
          kind: 'ab',
          labelA: 'Ветка A',
          labelB: 'Копирование',
          listA: branchA,
          listB: ['Наследует чужие ветки up_1..up_5 в слот очереди FIFO.'],
          cleanDesc
        };
      }
    }

    const orMatch = text.match(/Ветки улучшения\s+([^.]+?)\s+или\s+([^.]+?)\.?$/i);
    if (orMatch) {
      return {
        kind: 'ab',
        labelA: 'Ветка A',
        labelB: 'Ветка B',
        listA: [orMatch[1].trim()],
        listB: [orMatch[2].trim()],
        cleanDesc: text.replace(orMatch[0], '').trim()
      };
    }

    const cdRaw = String(cd || '—');
    const stRaw = String(stats || '');
    if (/улучш\.|ветка улучшения|пробужд\./i.test(`${stRaw} ${cdRaw} ${text}`)) {
      const baseCd = cdRaw.replace(/\s*\([^)]*\)/g, '').trim() || cdRaw;
      const cdParen = (cdRaw.match(/\(([^)]+)\)/) || [])[1] || '';
      const statParts = stRaw.split('•').map((x) => x.trim()).filter(Boolean);
      const statUpg = statParts.filter((x) => /улучш\.|пробужд\./i.test(x));
      const descUpg = text.match(/[^.]*(?:улучш|пробужд|ветка)[^.]*\./gi) || [];
      const listB = [];
      if (cdParen) listB.push(`Откат: ${cdParen}`);
      statUpg.forEach((x) => {
        if (!listB.includes(x)) listB.push(x);
      });
      descUpg.slice(0, 2).forEach((x) => {
        const t = x.trim();
        if (t && !listB.some((y) => y.includes(t.slice(0, 18)))) listB.push(t);
      });
      if (listB.length) {
        const isAwake = /пробужд/i.test(cdParen + ' ' + statUpg.join(' '));
        const listA = [`Откат: ${baseCd}`];
        if (statParts[0]) listA.push(statParts[0]);
        return {
          kind: 'upgrade',
          labelA: 'База',
          labelB: isAwake ? 'Улучш. / Пробужд.' : 'Улучшение',
          listA,
          listB,
          cleanDesc: text
        };
      }
    }

    return null;
  }

  function parseCodexMetrics(stats, cd) {
    const cdRaw = String(cd || '—').trim() || '—';
    const isPassiveCd = /пассив/i.test(cdRaw);
    const cdMain = cdRaw.split(/\s*[\(•]\s*/)[0].trim() || cdRaw;
    const cdSubMatch = cdRaw.match(/\(([^)]+)\)/);
    const cdSub = cdSubMatch ? cdSubMatch[1].trim() : '';
    let cdPct = 0;
    if (!isPassiveCd) {
      const minM = cdMain.match(/(\d+(?:[.,]\d+)?)\s*мин/i);
      const secM = cdMain.match(/(\d+(?:[.,]\d+)?)\s*с\b/i);
      if (minM) cdPct = 100;
      else if (secM) cdPct = Math.max(8, Math.min(100, (parseFloat(secM[1].replace(',', '.')) / 120) * 100));
      else cdPct = 35;
    }

    const parts = String(stats || '')
      .split(/\s*•\s*/)
      .map((x) => x.trim())
      .filter(Boolean);

    const dmgRe = /(?:урон|физ\.|маг\.|чист\.|молния|волн|финал|взрыв|импульс|\d+\s*×\s*\d+|0\s*урона)/i;
    const healRe = /(?:лечен|хил|реген)/i;
    const dmgParts = parts.filter((p) => dmgRe.test(p));
    const otherParts = parts.filter((p) => !dmgRe.test(p));

    let dmgLabel = 'Урон';
    let dmgMain = '—';
    let dmgSub = '';
    let dmgPct = 0;

    if (dmgParts.length) {
      const joinedDmg = dmgParts[0];
      if (/^0\s*урона$/i.test(joinedDmg) || /\b0\s*урона\b/i.test(joinedDmg)) {
        dmgMain = '0 (Контроль)';
        dmgPct = 0;
      } else {
        dmgMain = joinedDmg.replace(/\s*\([^)]*\)/g, '').trim() || joinedDmg;
        if (dmgMain.length > 44) dmgMain = dmgMain.slice(0, 42).trim() + '…';
        const subM = joinedDmg.match(/\(([^)]+)\)/);
        dmgSub = subM ? subM[1].trim() : (dmgParts[1] ? dmgParts[1].slice(0, 40) : '');
        const nums = [...dmgParts.join(' ').matchAll(/(\d+(?:[.,]\d+)?)/g)]
          .map((m) => parseFloat(m[1].replace(',', '.')))
          .filter((n) => n > 0 && n <= 30);
        const peak = nums.length ? Math.max(...nums) : 4;
        dmgPct = Math.max(12, Math.min(100, (peak / 16) * 100));
      }
    } else if (parts.some((p) => healRe.test(p))) {
      dmgLabel = 'Поддержка';
      const healSeg = parts.find((p) => healRe.test(p)) || parts[0];
      dmgMain = healSeg.slice(0, 42);
      dmgPct = 45;
    } else {
      dmgLabel = 'Тип';
      dmgMain = 'Утилити / Контроль';
      dmgPct = 20;
    }

    const effSource = otherParts.length ? otherParts : parts;
    let effMain = effSource[0] || 'Базовый эффект';
    let effSub = effSource.slice(1, 2).join(' · ');
    if (effMain.length > 48) {
      const shortened = effMain.slice(0, 46).trim();
      effMain = shortened + '…';
    }
    if (effSub.length > 48) effSub = effSub.slice(0, 46).trim() + '…';

    const rangeM = String(stats || '').match(/(\d+(?:[.,]\d+)?)\s*(?:бл\.|б\b)/i);
    const durM = String(stats || '').match(/(\d+(?:[.,]\d+)?)\s*с\b/i);
    let effPct = 35;
    let effLabel = 'Эффект / Зона';
    if (rangeM) {
      effLabel = 'Дальность / Эффект';
      effPct = Math.max(16, Math.min(100, (parseFloat(rangeM[1].replace(',', '.')) / 45) * 100));
    } else if (durM) {
      effPct = Math.max(18, Math.min(100, (parseFloat(durM[1].replace(',', '.')) / 12) * 100));
    }

    return {
      cd: { label: 'Перезарядка', main: cdMain, sub: cdSub, pct: cdPct, passive: isPassiveCd },
      dmg: { label: dmgLabel, main: dmgMain, sub: dmgSub, pct: dmgPct },
      eff: { label: effLabel, main: effMain, sub: effSub, pct: effPct }
    };
  }

  function renderCodexSkillsSectionHtml(k) {
    const skills = Array.isArray(k.skills) ? k.skills : [];
    const cardsHtml = skills
      .map((raw, si) => {
        const slot = raw[0] || `s${si + 1}`;
        const name = raw[1] || 'Способность';
        const stats = raw[2] || '';
        const cd = raw[3] || '—';
        const desc = raw[4] || '';
        const slore = raw[5] || '';
        const counter = raw[6] || '';

        const meta = classifyCodexSlot(slot, cd, stats);
        const metrics = parseCodexMetrics(stats, cd);
        const branches = parseCodexBranches(desc, stats, cd);
        const bodyText = branches && branches.cleanDesc ? branches.cleanDesc : desc;
        const iconKey = `${k.tag}_${si}`;
        const sico =
          typeof SKILL_ICONS !== 'undefined' && SKILL_ICONS && SKILL_ICONS[iconKey]
            ? SKILL_ICONS[iconKey]
            : '';

        const branchHtml = branches
          ? `
            <div class="ed-cx-branches" data-cx-branch-group="${escHtml(iconKey)}">
              <div class="ed-cx-branch-bar" role="tablist" aria-label="Ветки ${escHtml(name)}">
                <button type="button" class="ed-cx-branch-btn active" role="tab" aria-selected="true" data-cx-branch-btn="a">
                  <span class="ed-cx-branch-dot" aria-hidden="true"></span>
                  <span>${escHtml(branches.labelA)}</span>
                </button>
                <button type="button" class="ed-cx-branch-btn" role="tab" aria-selected="false" data-cx-branch-btn="b">
                  <span class="ed-cx-branch-dot" aria-hidden="true"></span>
                  <span>${escHtml(branches.labelB)}</span>
                </button>
              </div>
              <div class="ed-cx-branch-panels">
                <ul class="ed-cx-branch-panel is-active" data-cx-branch-panel="a">
                  ${branches.listA.map((item) => `<li>${escHtml(item)}</li>`).join('')}
                </ul>
                <ul class="ed-cx-branch-panel" data-cx-branch-panel="b">
                  ${branches.listB.map((item) => `<li>${escHtml(item)}</li>`).join('')}
                </ul>
              </div>
            </div>
          `
          : '';

        const footHtml =
          slore || counter
            ? `
              <div class="ed-cx-sk-foot">
                ${slore ? `<div class="ed-cx-sk-lore">&laquo;${escHtml(slore)}&raquo;</div>` : ''}
                ${
                  counter
                    ? `
                      <details class="ed-cx-counter">
                        <summary>Контр-плей / как избегать</summary>
                        <div class="ed-cx-counter-body">${escHtml(counter)}</div>
                      </details>
                    `
                    : ''
                }
              </div>
            `
            : '';

        return `
          <article class="ed-codex-skill is-${escHtml(meta.kind)}" style="--kc:${escHtml(k.color || '#e11d48')}">
            <div class="ed-cx-sk-top">
              <div class="ed-cx-sk-id">
                <div class="ed-cx-index-col">
                  <span class="ed-cx-num">${pad2(si + 1)}</span>
                  ${meta.sub ? `<span class="ed-cx-num-sub">${escHtml(meta.sub)}</span>` : ''}
                </div>
                ${sico ? `<div class="ed-cx-ico-wrap"><img src="${escHtml(sico)}" alt="${escHtml(name)}" loading="lazy"></div>` : ''}
                <div class="ed-cx-title-wrap">
                  <div class="ed-cx-slot-line">
                    <span class="ed-cx-slot-code">${escHtml(slot)}</span>
                    <span class="ed-cx-role-badge${meta.crimson ? ' is-crimson' : ''}${meta.kind === 'passive' ? ' is-passive' : ''}">${escHtml(meta.badge)}</span>
                  </div>
                  <h4 class="ed-cx-sk-name">${escHtml(name)}</h4>
                </div>
              </div>
            </div>

            ${bodyText ? `<p class="ed-cx-desc">${escHtml(bodyText)}</p>` : ''}

            <div class="ed-cx-metrics">
              <div class="ed-cx-metric">
                <span class="ed-cx-metric-lbl">${escHtml(metrics.cd.label)}</span>
                <span class="ed-cx-metric-val">${escHtml(metrics.cd.main)}</span>
                ${metrics.cd.sub ? `<span class="ed-cx-metric-sub">${escHtml(metrics.cd.sub)}</span>` : ''}
                <div class="ed-cx-bar-track">
                  <div class="ed-cx-bar${metrics.cd.passive ? ' is-passive' : ''}">
                    ${metrics.cd.passive ? '' : `<span class="ed-cx-bar-fill is-muted" style="width:${metrics.cd.pct.toFixed(0)}%"></span>`}
                  </div>
                </div>
              </div>
              <div class="ed-cx-metric">
                <span class="ed-cx-metric-lbl">${escHtml(metrics.dmg.label)}</span>
                <span class="ed-cx-metric-val">${escHtml(metrics.dmg.main)}</span>
                ${metrics.dmg.sub ? `<span class="ed-cx-metric-sub">${escHtml(metrics.dmg.sub)}</span>` : ''}
                <div class="ed-cx-bar-track">
                  <div class="ed-cx-bar">
                    <span class="ed-cx-bar-fill" style="width:${metrics.dmg.pct.toFixed(0)}%"></span>
                  </div>
                </div>
              </div>
              <div class="ed-cx-metric">
                <span class="ed-cx-metric-lbl">${escHtml(metrics.eff.label)}</span>
                <span class="ed-cx-metric-val">${escHtml(metrics.eff.main)}</span>
                ${metrics.eff.sub ? `<span class="ed-cx-metric-sub">${escHtml(metrics.eff.sub)}</span>` : ''}
                <div class="ed-cx-bar-track">
                  <div class="ed-cx-bar">
                    <span class="ed-cx-bar-fill is-kc" style="width:${metrics.eff.pct.toFixed(0)}%"></span>
                  </div>
                </div>
              </div>
            </div>

            ${branchHtml}
            ${footHtml}
          </article>
        `;
      })
      .join('');

    return `
      <section class="ed-codex-section ed-codex-skills" aria-label="Способности ${escHtml(k.name)}">
        <div class="ed-codex-head">
          <div class="ed-codex-head-copy">
            <span class="ed-codex-kicker">COMBAT CODEX // СПОСОБНОСТИ</span>
            <h3 class="ed-codex-title">Боевой арсенал &mdash; ${escHtml(k.name)}</h3>
          </div>
          <div class="ed-codex-summary">
            <span class="ed-codex-stat-tag">Слотов <strong>${escHtml(k.slots || skills.length)}</strong> (${skills.length} записей)</span>
            <span class="ed-codex-stat-tag is-tier is-crimson">Тир <strong>${escHtml(k.tier || 'A')}</strong></span>
            <span class="ed-codex-stat-tag">PBS <strong>${Number(k.total || k.pbs || 0).toFixed(1)}</strong></span>
          </div>
        </div>
        <div class="ed-codex-grid">${cardsHtml}</div>
      </section>
    `;
  }

  function renderCodexRelationsSectionHtml(k, d, dlgs) {
    const conns = Array.isArray(k.connections) ? k.connections : [];
    const safeDlgs = Array.isArray(dlgs) ? dlgs : [];

    let quotesHtml = '';
    if (safeDlgs.length) {
      quotesHtml = safeDlgs
        .map((dl) => {
          const ok = KITS.find((x) => x.tag === dl.other);
          if (!ok) return '';
          const copyText = `${k.name}: «${dl.mine}» — ${ok.name}: «${dl.theirs}»`;
          const ctxLabel = dl.tag ? dl.tag : `VS ${ok.name}`;
          return `
            <article class="ed-codex-quote">
              <div class="ed-cx-q-context">
                <span class="ed-cx-q-tag">${escHtml(ctxLabel)}</span>
              </div>
              <div class="ed-cx-q-lines">
                <div class="ed-cx-q-line">
                  <span class="ed-cx-q-speaker" style="--wc:${escHtml(k.color || '#e11d48')}">
                    ${k.img ? `<img src="${escHtml(k.img)}" alt="" loading="lazy">` : '<span class="ed-cx-q-speaker-dot"></span>'}
                    <span>${escHtml(k.name)}</span>
                  </span>
                  <p class="ed-cx-q-text">&laquo;${escHtml(dl.mine)}&raquo;</p>
                </div>
                <div class="ed-cx-q-line is-reply">
                  <button type="button" class="ed-cx-q-speaker" style="--wc:${escHtml(ok.color || '#e11d48')}" data-cx-select-kit="${escHtml(ok.tag)}" title="Открыть досье ${escHtml(ok.name)}">
                    ${ok.img ? `<img src="${escHtml(ok.img)}" alt="" loading="lazy">` : '<span class="ed-cx-q-speaker-dot"></span>'}
                    <span>${escHtml(ok.name)} &rarr;</span>
                  </button>
                  <p class="ed-cx-q-text">&laquo;${escHtml(dl.theirs)}&raquo;</p>
                </div>
              </div>
              <div class="ed-cx-q-foot">
                <button type="button" class="ed-cx-copy-btn" data-cx-copy="${escHtml(copyText)}">Копировать цитату</button>
              </div>
            </article>
          `;
        })
        .join('');
    } else {
      const fallbackQuote = (d && d.quote) || k.note || 'Запись в архиве Интелкории.';
      const copyText = `${k.name}: ${fallbackQuote}`;
      quotesHtml = `
        <article class="ed-codex-quote">
          <div class="ed-cx-q-context">
            <span class="ed-cx-q-tag">ЦИТАТА ДОСЬЕ</span>
          </div>
          <div class="ed-cx-q-lines">
            <div class="ed-cx-q-line">
              <span class="ed-cx-q-speaker" style="--wc:${escHtml(k.color || '#e11d48')}">
                ${k.img ? `<img src="${escHtml(k.img)}" alt="" loading="lazy">` : '<span class="ed-cx-q-speaker-dot"></span>'}
                <span>${escHtml(k.name)}</span>
              </span>
              <p class="ed-cx-q-text">${escHtml(fallbackQuote)}</p>
            </div>
          </div>
          <div class="ed-cx-q-foot">
            <button type="button" class="ed-cx-copy-btn" data-cx-copy="${escHtml(copyText)}">Копировать цитату</button>
          </div>
        </article>
      `;
    }

    const linksHtml = conns.length
      ? conns
          .map(([otag, rel]) => {
            const ok = KITS.find((x) => x.tag === otag);
            const oname = ok ? ok.name : otag;
            const ocol = ok ? ok.color : '#e11d48';
            const initials = String(oname || '?').slice(0, 2).toUpperCase();
            return `
              <button type="button" class="ed-codex-link" style="--lc:${escHtml(ocol)}" data-cx-select-kit="${escHtml(otag)}">
                <span class="ed-cx-link-ava">
                  ${ok && ok.img ? `<img src="${escHtml(ok.img)}" alt="${escHtml(oname)}" loading="lazy">` : escHtml(initials)}
                </span>
                <span class="ed-cx-link-body">
                  <span class="ed-cx-link-name">${escHtml(oname)}</span>
                  <span class="ed-cx-link-rel">${escHtml(rel || '')}</span>
                </span>
                <span class="ed-cx-link-arrow" aria-hidden="true">&rarr;</span>
              </button>
            `;
          })
          .join('')
      : `<div class="ed-cx-empty">Задокументированные связи этого чемпиона ещё не внесены в Кодекс.</div>`;

    return `
      <section class="ed-codex-section ed-codex-relations" aria-label="Реплики и связи ${escHtml(k.name)}">
        <div class="ed-codex-head">
          <div class="ed-codex-head-copy">
            <span class="ed-codex-kicker">DOSSIER NETWORK // СВЯЗИ И РЕПЛИКИ</span>
            <h3 class="ed-codex-title">Реплики перед боем и связи в Интелкории</h3>
          </div>
          <div class="ed-codex-summary">
            <span class="ed-codex-stat-tag">Диалогов <strong>${safeDlgs.length}</strong></span>
            <span class="ed-codex-stat-tag">Связей <strong>${conns.length}</strong></span>
          </div>
        </div>
        <div class="ed-codex-relations-grid">
          <div class="ed-cx-col">
            <div class="ed-cx-col-head">
              <span class="ed-cx-col-label">Боевые цитаты и реплики</span>
              <span class="ed-cx-col-count">${pad2(safeDlgs.length || 1)}</span>
            </div>
            <div class="ed-cx-quotes-list">${quotesHtml}</div>
          </div>
          <div class="ed-cx-col">
            <div class="ed-cx-col-head">
              <span class="ed-cx-col-label">Связанные чемпионы</span>
              <span class="ed-cx-col-count">${pad2(conns.length)}</span>
            </div>
            <div class="ed-cx-links-grid">${linksHtml}</div>
          </div>
        </div>
      </section>
    `;
  }

  function bindCodexEvents(container) {
    container.querySelectorAll('[data-cx-branch-group]').forEach((group) => {
      const buttons = group.querySelectorAll('[data-cx-branch-btn]');
      const panels = group.querySelectorAll('[data-cx-branch-panel]');
      buttons.forEach((btn) => {
        btn.addEventListener('click', () => {
          const target = btn.getAttribute('data-cx-branch-btn');
          if (!target || btn.classList.contains('active')) return;
          IntelcoriaSFX.play('click');
          buttons.forEach((b) => {
            const isAct = b === btn;
            b.classList.toggle('active', isAct);
            b.setAttribute('aria-selected', isAct ? 'true' : 'false');
          });
          panels.forEach((p) => {
            p.classList.toggle('is-active', p.getAttribute('data-cx-branch-panel') === target);
          });
        });
      });
    });

    container.querySelectorAll('[data-cx-copy]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const text = btn.getAttribute('data-cx-copy') || '';
        if (!text) return;
        IntelcoriaSFX.play('click');
        if (typeof copyLoreText === 'function') {
          copyLoreText(text, 'Цитата скопирована ✓');
        } else if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).catch(() => {});
        }
        const origLabel = btn.dataset.origLabel || btn.textContent;
        btn.dataset.origLabel = origLabel;
        btn.textContent = 'Скопировано ✓';
        btn.classList.add('is-copied');
        window.clearTimeout(btn._copyTimer);
        btn._copyTimer = window.setTimeout(() => {
          btn.textContent = origLabel;
          btn.classList.remove('is-copied');
        }, 1600);
      });
    });

    container.querySelectorAll('[data-cx-select-kit]').forEach((el) => {
      el.addEventListener('click', () => {
        const target = el.getAttribute('data-cx-select-kit');
        if (target && typeof selectKit === 'function') {
          selectKit(target);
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

    const codexSkillsHtml = renderCodexSkillsSectionHtml(k);
    const codexRelationsHtml = renderCodexRelationsSectionHtml(k, d, dlgs);

    const loreHtml = k.lore
      ? `
        <div class="hs-lore" style="--kc:${escHtml(k.color)}">
          <div class="hs-lore-lbl">Хроника ринга «Интелкория»</div>
          ${String(k.lore)
            .split(/\n\n+/)
            .map((p) => `<p>${escHtml(p)}</p>`)
            .join('')}
        </div>
      `
      : '';

    return `
      ${buildDossierToolbarHtml(k, idx)}

      <article class="ed-zine ed-poster ed-atmo-${escHtml(k.tag)} ${zineTheme === 'paper' ? 'theme-paper' : ''}" style="--kc:${escHtml(k.color)};--fc:${escHtml(fac.color)}">
        <div class="ed-atmo-layer" aria-hidden="true"></div>
        <div class="ed-holo-sheen" aria-hidden="true"></div>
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
        <div class="ed-hero-reel-card ed-inline-reel" data-ed-hrc-tag="${escHtml(k.tag)}" style="--kc:${escHtml(k.color)}">
          <div class="ed-hrc-head">
            <div class="ed-hrc-title">
              <span>&#127916;</span>
              <span>Персональный HyperFrames Reel (10с) &bull; ${escHtml(k.name)}</span>
            </div>
            <div class="ed-hrc-actions">
              <button type="button" class="ed-hrc-btn" data-ed-hrc-play="1">&#9654; Играть здесь</button>
              <button type="button" class="ed-hrc-btn hidden" data-ed-hrc-stop="1">&#9209; Стоп</button>
              <button type="button" class="ed-hrc-btn" data-ed-hrc-fs="1">&#9974; На весь экран</button>
            </div>
          </div>
          <div class="ed-hrc-stage" title="Нажми для запуска персонального 10с рила">
            <img class="ed-hrc-thumb" src="${escHtml(sceneSrc)}" alt="${escHtml(k.name)} — превью ролика" data-ed-fb="hrc-scene">
            <div class="ed-hrc-overlay">
              <div class="ed-hrc-play-circle">&#9654;</div>
              <div class="ed-hrc-caption">${escHtml(idxStr)} // ${escHtml(k.name)}</div>
              <div class="ed-hrc-sub">HYPERFRAMES 10S MOTION SHOWCASE &bull; СО ЗВУКОМ</div>
            </div>
          </div>
        </div>
        ${codexSkillsHtml}
        ${codexRelationsHtml}
        ${
          k.lore || k.note
            ? `
              <details class="ed-chronicle-fold">
                <summary>&#128220; Полная хроника и тех-заметка</summary>
                <div class="ed-chronicle-body">
                  ${loreHtml}
                  ${k.note ? `<div class="hs-note">${escHtml(k.note)}</div>` : ''}
                </div>
              </details>
            `
            : ''
        }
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
      attachSafeFallback(container.querySelector('img[data-ed-fb="hrc-scene"]'), sceneFb);
      bindDossierToolbarEvents(container);
      bindPosterTilt(container.querySelector('.ed-poster'));
      animatePosterZine(container);
      optimizeImages(container);
    };
  }

  // =========================================================================
  // P. PERFORMANCE HELPERS (lazy images, hidden-tab pause, Domain Clash CTA)
  // =========================================================================
  function optimizeImages(root) {
    const scope = root || document;
    const imgs = scope.querySelectorAll ? scope.querySelectorAll('img') : [];
    imgs.forEach((img) => {
      if (!img.hasAttribute('decoding')) img.setAttribute('decoding', 'async');
      if (img.hasAttribute('loading')) return;
      if (img.closest('#edHeroStage') || img.closest('.hero') || img.closest('.sb-brand') || img.closest('.ed-theater-shell')) return;
      img.setAttribute('loading', 'lazy');
    });
  }

  function installVisibilityPause() {
    const sync = () => document.body.classList.toggle('tab-hidden', document.hidden);
    document.addEventListener('visibilitychange', sync);
    sync();
  }

  function mountDomainClashShortButton() {
    const panel = document.getElementById('lore-domain-clash');
    if (!panel || panel.querySelector('[data-ed-dc-short]')) return Boolean(panel && panel.querySelector('[data-ed-dc-short]'));
    const wrap = document.createElement('div');
    wrap.className = 'ed-dc-short-wrap';
    wrap.innerHTML = '<button type="button" class="ed-dc-short-btn" data-ed-dc-short="1">&#128165; Смотреть 9:16 BSOD Short</button>';
    wrap.querySelector('button').addEventListener('click', () => {
      IntelcoriaSFX.play('bsod');
      openHyperFramesTheater('shorts', 'domain-clash');
    });
    panel.insertAdjacentElement('afterbegin', wrap);
    return true;
  }

  function watchDomainClashPanel() {
    if (mountDomainClashShortButton()) return;
    const host = document.getElementById('view-lore') || document.body;
    if (typeof MutationObserver === 'undefined') return;
    const obs = new MutationObserver(() => {
      if (mountDomainClashShortButton()) obs.disconnect();
    });
    obs.observe(host, { childList: true, subtree: true });
  }

  // =========================================================================
  // B2. TCG HOLOGRAPHIC 3D TILT (.ed-poster)
  // =========================================================================
  function bindPosterTilt(poster) {
    if (!poster || prefersReducedMotion()) return;
    if (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) return;

    let rafId = null;
    let targetRx = 0;
    let targetRy = 0;
    let mx = 50;
    let my = 50;
    let lastClientX = -9999;
    let lastClientY = -9999;
    let isHovering = false;

    function applyTilt() {
      rafId = null;
      if (!isHovering) return;
      poster.style.transform = `perspective(1100px) rotateX(${targetRx.toFixed(2)}deg) rotateY(${targetRy.toFixed(2)}deg)`;
      poster.style.setProperty('--mx', `${mx.toFixed(1)}%`);
      poster.style.setProperty('--my', `${my.toFixed(1)}%`);
    }

    function resetTilt() {
      isHovering = false;
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = null;
      }
      poster.classList.remove('is-tilting');
      poster.style.transform = '';
    }

    function updateFromClient(clientX, clientY) {
      const rect = poster.getBoundingClientRect();
      if (!rect || !rect.width || !rect.height) return;
      const inside =
        clientX >= rect.left - 1 &&
        clientX <= rect.right + 1 &&
        clientY >= rect.top - 1 &&
        clientY <= rect.bottom + 1;
      if (!inside) {
        resetTilt();
        return;
      }
      const px = (clientX - rect.left) / rect.width;
      const py = (clientY - rect.top) / rect.height;
      mx = Math.max(0, Math.min(100, px * 100));
      my = Math.max(0, Math.min(100, py * 100));
      targetRy = (px - 0.5) * 6.0;
      targetRx = (0.5 - py) * 5.0;
      isHovering = true;
      poster.classList.add('is-tilting');
      if (!rafId) rafId = window.requestAnimationFrame(applyTilt);
    }

    const onScrollOrResize = () => {
      if (!poster.isConnected) {
        window.removeEventListener('scroll', onScrollOrResize, true);
        window.removeEventListener('resize', onScrollOrResize);
        return;
      }
      if (!isHovering) return;
      if (!rafId) {
        rafId = window.requestAnimationFrame(() => {
          rafId = null;
          updateFromClient(lastClientX, lastClientY);
        });
      }
    };

    window.addEventListener('scroll', onScrollOrResize, { passive: true, capture: true });
    window.addEventListener('resize', onScrollOrResize, { passive: true });

    poster.addEventListener('pointermove', (e) => {
      if (e.pointerType === 'touch') return;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
      updateFromClient(lastClientX, lastClientY);
    });

    poster.addEventListener('pointerleave', resetTilt);
  }

  // =========================================================================
  // B3. CLIENT-SIDE PNG POSTER EXPORT (1200x800 HTML5 Canvas)
  // =========================================================================
  function loadCanvasImage(src) {
    return new Promise((resolve) => {
      if (!src) return resolve(null);
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => resolve(null);
      img.src = src;
    });
  }

  function wrapCanvasText(ctx, text, x, y, maxWidth, lineHeight, maxLines) {
    const words = String(text || '').split(/\s+/);
    let line = '';
    let lines = 0;
    for (let i = 0; i < words.length; i++) {
      const test = line ? line + ' ' + words[i] : words[i];
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, y + lines * lineHeight);
        line = words[i];
        lines++;
        if (maxLines && lines >= maxLines - 1) {
          let tail = line;
          while (i + 1 < words.length && ctx.measureText(tail + ' ' + words[i + 1] + '…').width <= maxWidth) {
            i++;
            tail += ' ' + words[i];
          }
          ctx.fillText(tail + (i < words.length - 1 ? '…' : ''), x, y + lines * lineHeight);
          return y + (lines + 1) * lineHeight;
        }
      } else {
        line = test;
      }
    }
    if (line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines++;
    }
    return y + lines * lineHeight;
  }

  function drawCoverImage(ctx, img, x, y, w, h, radius) {
    if (!img || !img.naturalWidth) return;
    ctx.save();
    ctx.beginPath();
    if (radius) {
      ctx.roundRect ? ctx.roundRect(x, y, w, h, radius) : ctx.rect(x, y, w, h);
    } else {
      ctx.rect(x, y, w, h);
    }
    ctx.clip();
    const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight);
    const dw = img.naturalWidth * scale;
    const dh = img.naturalHeight * scale;
    ctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 4, dw, dh);
    ctx.restore();
  }

  async function renderPosterCanvas(k, idx, includeExternalImgs) {
    const W = 1200;
    const H = 800;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');

    const isPaper = zineTheme === 'paper';
    const d = getDossierSafe(k.tag);
    const fac = getFactionSafe(k.tag);
    const idxStr = pad2(idx + 1);
    const accent = k.color || '#818cf8';

    const bg = isPaper ? '#ece8df' : '#0b0e16';
    const bgAlt = isPaper ? '#e1dcd0' : '#121625';
    const ink = isPaper ? '#141412' : '#f8fafc';
    const muted = isPaper ? '#4c4942' : '#94a3b8';
    const line = isPaper ? 'rgba(20,20,18,0.28)' : 'rgba(255,255,255,0.16)';
    const lineStrong = isPaper ? 'rgba(20,20,18,0.82)' : 'rgba(255,255,255,0.34)';

    // Background
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Subtle accent halo in center
    const grad = ctx.createRadialGradient(600, 410, 40, 600, 410, 290);
    grad.addColorStop(0, isPaper ? 'rgba(20,20,18,0.12)' : accent + '44');
    grad.addColorStop(1, 'transparent');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    // 3-Column Swiss hairline grid
    const col1 = 350;
    const col2 = 830;
    ctx.strokeStyle = line;
    ctx.lineWidth = 1;
    ctx.strokeRect(20.5, 20.5, W - 41, H - 41);
    ctx.beginPath();
    ctx.moveTo(col1 + 0.5, 20);
    ctx.lineTo(col1 + 0.5, H - 20);
    ctx.moveTo(col2 + 0.5, 20);
    ctx.lineTo(col2 + 0.5, H - 20);
    ctx.moveTo(20, 128.5);
    ctx.lineTo(col1, 128.5);
    ctx.moveTo(20, 360.5);
    ctx.lineTo(col1, 360.5);
    ctx.moveTo(20, 648.5);
    ctx.lineTo(col1, 648.5);
    ctx.moveTo(col2, 92.5);
    ctx.lineTo(W - 20, 92.5);
    ctx.moveTo(col2, 326.5);
    ctx.lineTo(W - 20, 326.5);
    ctx.moveTo(col2, 500.5);
    ctx.lineTo(W - 20, 500.5);
    ctx.stroke();

    // Load images safely
    const inkImg = includeExternalImgs
      ? (await loadCanvasImage(`assets/editorial/${k.tag}_ink.jpg`)) || (await loadCanvasImage(k.img))
      : await loadCanvasImage(k.img);
    const sceneImg = includeExternalImgs
      ? (await loadCanvasImage(`assets/editorial/${k.tag}_scene.jpg`)) || (await loadCanvasImage(getSceneFallback(fac.id)))
      : null;

    // LEFT COLUMN
    ctx.fillStyle = ink;
    ctx.font = '700 13px "JetBrains Mono", monospace';
    ctx.fillText((k.roleLabel || '').toUpperCase().slice(0, 26), 38, 52);
    ctx.fillStyle = muted;
    ctx.font = '400 12px "Inter", sans-serif';
    wrapCanvasText(ctx, d ? d.codex : k.title, 38, 76, 294, 18, 2);

    // Close-up portrait
    ctx.fillStyle = bgAlt;
    ctx.fillRect(38, 148, 294, 180);
    if (k.img) {
      const baseAva = await loadCanvasImage(k.img);
      drawCoverImage(ctx, baseAva || inkImg, 38, 148, 294, 180, 0);
    }
    ctx.strokeStyle = lineStrong;
    ctx.strokeRect(38.5, 148.5, 293, 179);

    ctx.fillStyle = muted;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(`RAW ${Number(k.raw || 0).toFixed(1)}  ·  UTIL ${Number(k.util || 0).toFixed(1)}  ·  ${k.slots} СЛ.`, 38, 348);

    // Peak & Price
    ctx.fillStyle = isPaper ? '#141412' : accent;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('⚡ ПИК СИЛЫ', 38, 388);
    ctx.fillStyle = ink;
    ctx.font = '400 12.5px "Inter", sans-serif';
    wrapCanvasText(ctx, d ? d.peak : k.note, 38, 410, 294, 19, 5);

    ctx.fillStyle = isPaper ? '#141412' : accent;
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.fillText('🔥 ЦЕНА / ТРЕЩИНА', 38, 526);
    ctx.fillStyle = ink;
    ctx.font = '400 12.5px "Inter", sans-serif';
    wrapCanvasText(ctx, d ? d.price : '', 38, 548, 294, 19, 4);

    // Bottom-left giant index + 5 ticks
    ctx.fillStyle = ink;
    ctx.font = '800 78px "Manrope", "Inter", sans-serif';
    ctx.fillText(idxStr, 36, 744);
    ctx.fillStyle = lineStrong;
    for (let t = 0; t < 5; t++) {
      ctx.fillRect(142, 694 + t * 11, 34, 2);
    }
    ctx.strokeStyle = lineStrong;
    for (let c = 0; c < 3; c++) {
      ctx.beginPath();
      ctx.arc(306, 686 + c * 24, 13, 0, Math.PI * 2);
      ctx.stroke();
    }

    // CENTER HERO COLUMN
    // Top band
    ctx.fillStyle = isPaper ? '#141412' : '#05060b';
    ctx.fillRect(425, 20, 330, 86);
    ctx.fillStyle = accent;
    ctx.fillRect(425, 104, 330, 3);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(454, 48);
    ctx.lineTo(454, 74);
    ctx.moveTo(441, 61);
    ctx.lineTo(467, 61);
    ctx.stroke();
    ctx.fillStyle = isPaper ? '#ece8df' : '#f8fafc';
    ctx.font = '400 12px "Inter", sans-serif';
    wrapCanvasText(ctx, d && d.vsTag ? d.vsTag : k.note, 482, 50, 256, 17, 3);

    // Concentric rings
    ctx.strokeStyle = isPaper ? 'rgba(20,20,18,0.45)' : 'rgba(255,255,255,0.24)';
    ctx.lineWidth = 1.2;
    [214, 188, 156].forEach((r, ri) => {
      ctx.save();
      if (ri === 0) ctx.setLineDash([6, 6]);
      ctx.beginPath();
      ctx.arc(590, 424, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    });

    // Editorial ink portrait
    drawCoverImage(ctx, inkImg, 434, 186, 312, 436, [156, 156, 14, 14]);
    ctx.strokeStyle = lineStrong;
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    if (ctx.roundRect) ctx.roundRect(434, 186, 312, 436, [156, 156, 14, 14]);
    else ctx.rect(434, 186, 312, 436);
    ctx.stroke();

    // Center footer
    ctx.fillStyle = muted;
    ctx.font = '600 12px "JetBrains Mono", monospace';
    ctx.fillText(`INTELCORIA // ARCHIVE 26.3   ·   TIER ${k.tier || 'A'}   ·   PBS ${Number(k.total || 0).toFixed(1)}`, 392, 748);

    // RIGHT COLUMN
    ctx.fillStyle = muted;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText('INTELCORIA EDITION // 26.3', 852, 62);
    ctx.fillStyle = isPaper ? '#141412' : accent;
    ctx.fillText((fac.name || '').toUpperCase().slice(0, 22), 852, 80);

    // Giant right numeral + display name
    ctx.fillStyle = ink;
    ctx.font = '800 84px "Manrope", "Inter", sans-serif';
    ctx.fillText(idxStr, 850, 180);
    ctx.font = '800 40px "Cinzel", Georgia, serif';
    wrapCanvasText(ctx, k.name, 852, 236, 308, 44, 2);
    ctx.fillStyle = isPaper ? '#3b3934' : accent;
    ctx.font = '600 14px "Inter", sans-serif';
    wrapCanvasText(ctx, k.title || k.roleLabel, 852, 294, 308, 19, 2);

    // Hook quote
    ctx.fillStyle = ink;
    ctx.font = 'italic 15px Georgia, serif';
    wrapCanvasText(ctx, d ? d.quote : k.note, 852, 362, 308, 22, 5);

    // Scenic inset panel
    ctx.fillStyle = bgAlt;
    ctx.fillRect(852, 524, 308, 174);
    if (sceneImg) {
      drawCoverImage(ctx, sceneImg, 852, 524, 308, 174, 0);
    }
    ctx.strokeStyle = lineStrong;
    ctx.strokeRect(852.5, 524.5, 307, 173);

    ctx.fillStyle = muted;
    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.fillText(`СЦЕНА // ${k.tag.toUpperCase()}`, 852, 722);
    ctx.fillText(`SECTOR ${idxStr}`, 1084, 722);

    return canvas;
  }

  async function exportPosterPng(tag, btn) {
    if (typeof KITS === 'undefined' || !KITS.length) return;
    const idx = getKitIndex(tag);
    const k = KITS[idx] || KITS[0];
    const origLabel = btn ? btn.innerHTML : '';
    if (btn) {
      btn.disabled = true;
      btn.innerHTML = '&#9203; Рендер PNG...';
    }
    try {
      let canvas = await renderPosterCanvas(k, idx, true);
      let dataUrl = null;
      try {
        dataUrl = canvas.toDataURL('image/png');
      } catch (_) {
        // Fallback without external local images if file:// tainted canvas
        canvas = await renderPosterCanvas(k, idx, false);
        dataUrl = canvas.toDataURL('image/png');
      }
      const a = document.createElement('a');
      a.href = dataUrl;
      a.download = `intelcoria-${k.tag}-poster.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      IntelcoriaSFX.play('decrypt');
      if (typeof showLoreToast === 'function') {
        showLoreToast(`Постер ${k.name} сохранён (PNG) ✓`);
      }
    } catch (_) {
      if (typeof showLoreToast === 'function') {
        showLoreToast('Не удалось экспортировать PNG');
      }
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.innerHTML = origLabel;
      }
    }
  }

  // =========================================================================
  // B4. EDITORIAL VS-COMPARE MAGAZINE HEADER (wraps renderCompareView)
  // =========================================================================
  function installCompareViewOverride() {
    if (typeof window.renderCompareView !== 'function') return;
    origRenderCompareView = window.renderCompareView;

    window.renderCompareView = function editorialRenderCompareView() {
      origRenderCompareView.apply(this, arguments);
      const body = document.getElementById('cmpBody');
      if (!body || typeof KITS === 'undefined' || !KITS.length) return;

      const tagA = typeof cmpTagA !== 'undefined' ? cmpTagA : KITS[0].tag;
      const tagB = typeof cmpTagB !== 'undefined' ? cmpTagB : (KITS[1] || KITS[0]).tag;
      const a = KITS.find((x) => x.tag === tagA) || KITS[0];
      const b = KITS.find((x) => x.tag === tagB) || KITS[1] || KITS[0];
      const dA = getDossierSafe(a.tag);
      const dB = getDossierSafe(b.tag);
      const duel = typeof getDuelData === 'function' ? getDuelData(a.tag, b.tag) : null;

      const banner = document.createElement('div');
      banner.className = 'ed-vs-banner';
      banner.style.setProperty('--ka', a.color || '#38bdf8');
      banner.style.setProperty('--kb', b.color || '#fb7185');
      banner.innerHTML = `
        <div class="ed-vs-grid">
          <div class="ed-vs-side" style="--side-c:${escHtml(a.color)}">
            <div class="ed-vs-portrait">
              <img src="assets/editorial/${escHtml(a.tag)}_ink.jpg" alt="${escHtml(a.name)}" data-ed-vs-fb="a">
            </div>
            <div class="ed-vs-meta">
              <span class="ed-vs-codex">${escHtml(dA ? dA.codex : a.roleLabel)}</span>
              <h3 class="ed-vs-name">${escHtml(a.name)}</h3>
              <span class="ed-vs-sub">Тир ${escHtml(a.tier || 'A')} &middot; PBS ${Number(a.total || 0).toFixed(1)}</span>
            </div>
          </div>

          <div class="ed-vs-center">
            <div class="ed-vs-emblem">VS</div>
            ${duel ? `<div class="ed-vs-tag">${escHtml(duel.tag)}</div>` : ''}
            ${duel && duel.stake ? `<div class="ed-vs-stake">${escHtml(duel.stake)}</div>` : ''}
          </div>

          <div class="ed-vs-side right" style="--side-c:${escHtml(b.color)}">
            <div class="ed-vs-portrait">
              <img src="assets/editorial/${escHtml(b.tag)}_ink.jpg" alt="${escHtml(b.name)}" data-ed-vs-fb="b">
            </div>
            <div class="ed-vs-meta">
              <span class="ed-vs-codex">${escHtml(dB ? dB.codex : b.roleLabel)}</span>
              <h3 class="ed-vs-name">${escHtml(b.name)}</h3>
              <span class="ed-vs-sub">Тир ${escHtml(b.tier || 'A')} &middot; PBS ${Number(b.total || 0).toFixed(1)}</span>
            </div>
          </div>
        </div>
        ${
          duel
            ? `
              <div class="ed-vs-lines">
                <div class="ed-vs-line" style="--side-c:${escHtml(a.color)}">
                  <strong>${escHtml(a.name)}</strong>
                  &laquo;${escHtml(duel.lineA)}&raquo;
                </div>
                <div class="ed-vs-line" style="--side-c:${escHtml(b.color)}">
                  <strong>${escHtml(b.name)}</strong>
                  &laquo;${escHtml(duel.lineB)}&raquo;
                </div>
              </div>
            `
            : ''
        }
      `;

      body.prepend(banner);
      attachSafeFallback(banner.querySelector('img[data-ed-vs-fb="a"]'), a.img || getSceneFallback(getFactionSafe(a.tag).id));
      attachSafeFallback(banner.querySelector('img[data-ed-vs-fb="b"]'), b.img || getSceneFallback(getFactionSafe(b.tag).id));
    };
  }

  // =========================================================================
  // B5. NON-DESTRUCTIVE SFX HOOKS FOR SELECTKIT / DUEL / SECRETS
  // =========================================================================
  function installSFXHooks() {
    if (typeof window.selectKit === 'function' && !window.selectKit.__edSfxWrapped) {
      const origSelectKit = window.selectKit;
      window.selectKit = function sfxSelectKit(tag) {
        playHeroSound(tag);
        return origSelectKit.apply(this, arguments);
      };
      window.selectKit.__edSfxWrapped = true;
    }

    if (typeof window.swapDuelHeroes === 'function' && !window.swapDuelHeroes.__edSfxWrapped) {
      const origSwap = window.swapDuelHeroes;
      window.swapDuelHeroes = function sfxSwapDuel() {
        IntelcoriaSFX.play('duel');
        return origSwap.apply(this, arguments);
      };
      window.swapDuelHeroes.__edSfxWrapped = true;
    }

    if (typeof window.randomizeDuel === 'function' && !window.randomizeDuel.__edSfxWrapped) {
      const origRand = window.randomizeDuel;
      window.randomizeDuel = function sfxRandDuel() {
        IntelcoriaSFX.play('duel');
        return origRand.apply(this, arguments);
      };
      window.randomizeDuel.__edSfxWrapped = true;
    }

    document.addEventListener('click', (e) => {
      const secBtn = e.target && e.target.closest ? e.target.closest('.hd-secret-btn') : null;
      if (secBtn) {
        IntelcoriaSFX.play('decrypt');
      }
    });
  }

  // =========================================================================
  // C. UNIFIED FULLSCREEN «КИНОТЕАТР HYPERFRAMES» (IFRAME THEATER PLAYER)
  // =========================================================================
  const SHORTS_FEED = [
    { id: 'sideros-ruben', label: 'Сидерос & Рубен', color: '#f97316', sfx: 'tokamak' },
    { id: 'domain-clash', label: 'Domain Clash BSOD', color: '#22d3ee', sfx: 'bsod' },
    { id: 'sideros-baryon', label: 'Сидерос vs Барион', color: '#a855f7', sfx: 'void' },
    { id: 'abilier-glitch', label: 'Абилиер vs Глитч', color: '#818cf8', sfx: 'bsod' },
    { id: 'baron-gambler', label: 'Барон vs Гэмблер', color: '#fbbf24', sfx: 'coin' },
    { id: 'freezer-prion', label: 'Фризер vs Прион', color: '#38bdf8', sfx: 'frost' }
  ];

  let theaterTab = 'trailer'; // 'trailer' | 'shorts' | 'hero'
  let theaterShortId = 'sideros-ruben';
  let theaterHeroTag = 'sideros';

  function getTheaterSrc(tab, arg) {
    if (tab === 'shorts' || tab === 'short' || tab === 'dc') {
      const slug = tab === 'dc' ? 'domain-clash' : tab === 'short' ? 'sideros-ruben' : (arg || theaterShortId || 'sideros-ruben');
      return `hyperframes-reel/shorts.html?id=${encodeURIComponent(slug)}&autoplay=1`;
    }
    if (tab === 'hero') return `hyperframes-reel/hero.html?tag=${encodeURIComponent(arg || theaterHeroTag || 'sideros')}&autoplay=1`;
    return 'hyperframes-reel/index.html?autoplay=1';
  }

  function getTheaterDirectUrl(tab, arg) {
    if (tab === 'shorts' || tab === 'short' || tab === 'dc') {
      const slug = tab === 'dc' ? 'domain-clash' : tab === 'short' ? 'sideros-ruben' : (arg || theaterShortId || 'sideros-ruben');
      return `hyperframes-reel/shorts.html?id=${encodeURIComponent(slug)}`;
    }
    if (tab === 'hero') return `hyperframes-reel/hero.html?tag=${encodeURIComponent(arg || theaterHeroTag || 'sideros')}`;
    return 'hyperframes-reel/index.html';
  }

  function ensureTheaterModal() {
    let modal = document.getElementById('edReelModal');
    if (modal) return modal;

    const kitsList = typeof KITS !== 'undefined' && Array.isArray(KITS) ? KITS : [];

    modal = document.createElement('div');
    modal.id = 'edReelModal';
    modal.className = 'ed-reel-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', 'Кинотеатр HyperFrames — Intelcoria');

    modal.innerHTML = `
      <div class="ed-theater-shell">
        <div class="ed-theater-bar">
          <div class="ed-theater-tabs" role="tablist" aria-label="Выбор ролика HyperFrames">
            <button type="button" class="ed-theater-tab" data-ed-th-tab="trailer">&#127916; 16:9 Трейлер</button>
            <button type="button" class="ed-theater-tab" data-ed-th-tab="shorts">&#128241; 9:16 Shorts (6 роликов)</button>
            <button type="button" class="ed-theater-tab" data-ed-th-tab="hero">&#9889; Рилы 17 героев</button>
          </div>
          <div style="display:flex;align-items:center;gap:8px;">
            <a href="hyperframes-reel/index.html" target="_blank" rel="noopener" class="ed-reel-close" id="edTheaterDirectLink" style="text-decoration:none;">&#8599; Открыть отдельно</a>
            <button type="button" class="ed-reel-close" id="edReelCloseBtn">&#10005; Закрыть</button>
          </div>
        </div>

        <div class="ed-theater-heroes hidden" id="edTheaterShorts" aria-label="Выбор 9:16 Short">
          ${SHORTS_FEED
            .map(
              (s, si) => `
                <button type="button" class="ed-th-hero-chip" style="--hc:${escHtml(s.color)}" data-ed-th-short="${escHtml(s.id)}">
                  <span class="ed-th-hero-dot"></span>
                  <span>${pad2(si + 1)} ${escHtml(s.label)}</span>
                </button>
              `
            )
            .join('')}
        </div>

        <div class="ed-theater-heroes hidden" id="edTheaterHeroes" aria-label="Быстрый выбор героя">
          ${kitsList
            .map(
              (k, ki) => `
                <button type="button" class="ed-th-hero-chip" style="--hc:${escHtml(k.color)}" data-ed-th-hero="${escHtml(k.tag)}">
                  <span class="ed-th-hero-dot"></span>
                  <span>${pad2(ki + 1)} ${escHtml(k.name)}</span>
                </button>
              `
            )
            .join('')}
        </div>

        <div class="ed-theater-viewport">
          <div class="ed-theater-frame-wrap" id="edTheaterFrameWrap">
            <iframe class="ed-theater-iframe" id="edTheaterIframe" src="about:blank" allow="autoplay" allowfullscreen title="Кинотеатр HyperFrames"></iframe>
          </div>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    modal.querySelector('#edReelCloseBtn').addEventListener('click', closeHyperFramesReel);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeHyperFramesReel();
    });

    modal.querySelectorAll('[data-ed-th-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextTab = btn.getAttribute('data-ed-th-tab');
        IntelcoriaSFX.play(nextTab === 'shorts' ? 'ruben' : 'click');
        setTheaterState(nextTab, nextTab === 'shorts' ? theaterShortId : theaterHeroTag);
      });
    });

    modal.querySelectorAll('[data-ed-th-short]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-ed-th-short');
        const item = SHORTS_FEED.find((x) => x.id === id);
        IntelcoriaSFX.play(item ? item.sfx : 'ruben');
        setTheaterState('shorts', id);
      });
    });

    modal.querySelectorAll('[data-ed-th-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-ed-th-hero');
        playHeroSound(tag);
        setTheaterState('hero', tag);
      });
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) {
        closeHyperFramesReel();
      }
    });

    const vp = modal.querySelector('.ed-theater-viewport');
    if (vp && window.ResizeObserver) {
      new ResizeObserver(fitTheaterFrame).observe(vp);
    }
    window.addEventListener('resize', fitTheaterFrame);

    return modal;
  }

  function fitTheaterFrame() {
    const modal = document.getElementById('edReelModal');
    if (!modal || !modal.classList.contains('open')) return;
    const vp = modal.querySelector('.ed-theater-viewport');
    const wrap = modal.querySelector('#edTheaterFrameWrap');
    if (!vp || !wrap) return;
    const vw = Math.max(180, vp.clientWidth - 4);
    const vh = Math.max(160, vp.clientHeight - 4);
    const isVert = wrap.classList.contains('is-vertical');
    const barH = 64;
    let w, h;
    if (isVert) {
      const availStageH = Math.max(120, vh - barH);
      w = Math.min(vw, availStageH * (9 / 16));
      h = Math.min(vh, w * (16 / 9) + barH);
      if (h > vh) {
        h = vh;
        w = Math.max(120, (h - barH) * (9 / 16));
      }
    } else {
      const availStageH = Math.max(120, vh - barH);
      w = Math.min(vw, availStageH * (16 / 9));
      h = Math.min(vh, w * (9 / 16) + barH);
      if (h > vh) {
        h = vh;
        w = Math.max(180, (h - barH) * (16 / 9));
      }
    }
    wrap.style.width = Math.floor(w) + 'px';
    wrap.style.height = Math.floor(h) + 'px';
  }

  function setTheaterState(tab, arg) {
    const modal = ensureTheaterModal();
    if (tab === 'short') {
      theaterTab = 'shorts';
      theaterShortId = arg || 'sideros-ruben';
    } else if (tab === 'dc') {
      theaterTab = 'shorts';
      theaterShortId = arg || 'domain-clash';
    } else if (tab === 'shorts') {
      theaterTab = 'shorts';
      if (arg) theaterShortId = arg;
    } else if (tab === 'hero') {
      theaterTab = 'hero';
      if (arg) theaterHeroTag = arg;
    } else {
      theaterTab = 'trailer';
    }

    modal.querySelectorAll('[data-ed-th-tab]').forEach((btn) => {
      btn.classList.toggle('active', btn.getAttribute('data-ed-th-tab') === theaterTab);
    });

    const shortsStrip = modal.querySelector('#edTheaterShorts');
    if (shortsStrip) {
      shortsStrip.classList.toggle('hidden', theaterTab !== 'shorts');
      shortsStrip.querySelectorAll('[data-ed-th-short]').forEach((chip) => {
        const isAct = chip.getAttribute('data-ed-th-short') === theaterShortId;
        chip.classList.toggle('active', isAct);
        if (isAct && theaterTab === 'shorts') {
          try {
            chip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          } catch (_) {}
        }
      });
    }

    const heroStrip = modal.querySelector('#edTheaterHeroes');
    if (heroStrip) {
      heroStrip.classList.toggle('hidden', theaterTab !== 'hero');
      heroStrip.querySelectorAll('[data-ed-th-hero]').forEach((chip) => {
        const isAct = chip.getAttribute('data-ed-th-hero') === theaterHeroTag;
        chip.classList.toggle('active', isAct);
        if (isAct && theaterTab === 'hero') {
          try {
            chip.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'center' });
          } catch (_) {}
        }
      });
    }

    const wrap = modal.querySelector('#edTheaterFrameWrap');
    if (wrap) {
      wrap.classList.toggle('is-vertical', theaterTab === 'shorts');
    }

    const activeArg = theaterTab === 'shorts' ? theaterShortId : theaterHeroTag;
    const directLink = modal.querySelector('#edTheaterDirectLink');
    if (directLink) {
      directLink.href = getTheaterDirectUrl(theaterTab, activeArg);
    }

    const iframe = modal.querySelector('#edTheaterIframe');
    if (iframe) {
      iframe.src = getTheaterSrc(theaterTab, activeArg);
    }

    requestAnimationFrame(fitTheaterFrame);
  }

  function openHyperFramesTheater(tab, arg) {
    const modal = ensureTheaterModal();
    modal.classList.add('open');
    document.body.classList.add('modal-open');
    setTheaterState(tab || 'trailer', arg);
    requestAnimationFrame(fitTheaterFrame);
  }

  function openHyperFramesReel() {
    openHyperFramesTheater('trailer');
  }

  function openHeroReel(tag) {
    const targetTag = tag || (typeof selectedKitTag !== 'undefined' ? selectedKitTag : 'sideros');
    playHeroSound(targetTag);
    openHyperFramesTheater('hero', targetTag);
  }

  function closeHyperFramesReel() {
    const modal = document.getElementById('edReelModal');
    if (modal) {
      modal.classList.remove('open');
      const iframe = modal.querySelector('#edTheaterIframe');
      if (iframe) iframe.src = 'about:blank';
    }
    document.body.classList.remove('modal-open');
  }

  // Expose global hero reel & theater openers for combat-hud and inline buttons
  window.openHeroReel = openHeroReel;
  window.openHyperFramesTheater = openHyperFramesTheater;

  // =========================================================================
  // P2. LEGACY UI COLLAPSE (#view-combat + #view-alchemy)
  // =========================================================================
  function collapseLegacyUI() {
    // 1. #view-combat: hide all legacy children except #chHudRoot + toggle button
    const combat = document.getElementById('view-combat');
    if (combat && !combat.querySelector('#edLegacyCombatToggle')) {
      const legacyEls = Array.from(combat.children).filter(
        (el) => el.id !== 'chHudRoot' && el.id !== 'edLegacyCombatToggle'
      );
      if (legacyEls.length) {
        legacyEls.forEach((el) => el.classList.add('ed-legacy-hidden'));
        const toggleWrap = document.createElement('div');
        toggleWrap.id = 'edLegacyCombatToggle';
        toggleWrap.className = 'ed-legacy-toggle-wrap';
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'ed-legacy-toggle-btn';
        btn.innerHTML = '&#128194; Показать классические таблицы (Legacy)';
        let shown = false;
        btn.addEventListener('click', () => {
          shown = !shown;
          IntelcoriaSFX.play('click');
          legacyEls.forEach((el) => el.classList.toggle('ed-legacy-hidden', !shown));
          btn.innerHTML = shown
            ? '&#128193; Скрыть классические таблицы (Legacy)'
            : '&#128194; Показать классические таблицы (Legacy)';
        });
        toggleWrap.appendChild(btn);
        combat.appendChild(toggleWrap);
      }
    }

    // 2. #view-alchemy: hide redundant static top .banner-inline when #agCauldronStage is present
    const alchemy = document.getElementById('view-alchemy');
    if (alchemy && alchemy.querySelector('#agCauldronStage')) {
      const topBanner = alchemy.querySelector(':scope > .banner-inline');
      if (topBanner) topBanner.classList.add('ed-legacy-hidden');
    }
  }

  function installLegacyCollapse() {
    collapseLegacyUI();
    window.setTimeout(collapseLegacyUI, 250);
    window.setTimeout(collapseLegacyUI, 900);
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
    installCompareViewOverride();
    installSFXHooks();
    installVisibilityPause();
    watchDomainClashPanel();
    installLegacyCollapse();
    optimizeImages(document);

    // Re-render current hero showcase immediately in poster-zine mode
    if (typeof window.renderHeroShowcase === 'function') {
      window.renderHeroShowcase();
    }

    // Expose safe public hooks
    window.IntelcoriaEditorial = {
      openReel: openHyperFramesReel,
      openTheater: openHyperFramesTheater,
      openHeroReel,
      closeReel: closeHyperFramesReel,
      exportPosterPng,
      sfx: IntelcoriaSFX,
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

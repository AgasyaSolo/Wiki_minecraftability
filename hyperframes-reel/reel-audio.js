(function (global) {
  'use strict';

  function createDeterministicNoiseBuffer(ctx, durationSec) {
    const sampleRate = ctx.sampleRate || 44100;
    const length = Math.max(1, Math.floor(sampleRate * durationSec));
    const buffer = ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 0x51a7c3d9;
    for (let i = 0; i < length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      data[i] = (seed / 0xffffffff) * 2 - 1;
    }
    return buffer;
  }

  function createReelAudio(options) {
    const opts = options || {};
    const isRenderMode = Boolean(
      opts.isRenderMode ||
      global.__HYPERFRAMES__ ||
      new URLSearchParams(global.location ? global.location.search : '').get('render') === '1' ||
      (typeof navigator !== 'undefined' && navigator.webdriver)
    );

    const cues = Array.isArray(opts.cues) ? opts.cues.slice().sort(function (a, b) { return a.t - b.t; }) : [];
    const baseFreq = typeof opts.baseFreq === 'number' ? opts.baseFreq : 55; // A1 dark drone

    let ctx = null;
    let masterGain = null;
    let compressor = null;
    let droneGain = null;
    let droneOsc1 = null;
    let droneOsc2 = null;
    let droneSub = null;
    let droneFilter = null;
    let lfoOsc = null;
    let noiseBuffer = null;

    let muted = Boolean(opts.muted);
    let volume = typeof opts.volume === 'number' ? Math.max(0, Math.min(1, opts.volume)) : 0.72;
    let isPlaying = false;
    let lastTime = -1;
    let lastBeatIdx = -1;

    function ensureContext() {
      if (isRenderMode) return false;
      const AudioCtx = global.AudioContext || global.webkitAudioContext;
      if (!AudioCtx) return false;

      if (!ctx) {
        ctx = new AudioCtx();
        compressor = ctx.createDynamicsCompressor();
        compressor.threshold.value = -14;
        compressor.knee.value = 18;
        compressor.ratio.value = 6;
        compressor.attack.value = 0.005;
        compressor.release.value = 0.16;

        masterGain = ctx.createGain();
        masterGain.gain.value = muted ? 0 : volume * 0.44;
        masterGain.connect(compressor);
        compressor.connect(ctx.destination);

        noiseBuffer = createDeterministicNoiseBuffer(ctx, 1.2);
        setupDrone();
      }

      if (ctx.state === 'suspended') {
        ctx.resume().catch(function () {});
      }
      return true;
    }

    function setupDrone() {
      droneFilter = ctx.createBiquadFilter();
      droneFilter.type = 'lowpass';
      droneFilter.frequency.value = 220;
      droneFilter.Q.value = 3.2;

      droneGain = ctx.createGain();
      droneGain.gain.value = 0.0001;

      droneOsc1 = ctx.createOscillator();
      droneOsc1.type = 'sawtooth';
      droneOsc1.frequency.value = baseFreq;

      droneOsc2 = ctx.createOscillator();
      droneOsc2.type = 'triangle';
      droneOsc2.frequency.value = baseFreq * 1.498; // Dark fifth
      droneOsc2.detune.value = -7;

      droneSub = ctx.createOscillator();
      droneSub.type = 'sine';
      droneSub.frequency.value = baseFreq;

      lfoOsc = ctx.createOscillator();
      lfoOsc.type = 'sine';
      lfoOsc.frequency.value = 0.45;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 75;
      lfoOsc.connect(lfoGain);
      lfoGain.connect(droneFilter.frequency);

      const g1 = ctx.createGain(); g1.gain.value = 0.28;
      const g2 = ctx.createGain(); g2.gain.value = 0.22;
      const gSub = ctx.createGain(); gSub.gain.value = 0.46;

      droneOsc1.connect(g1); g1.connect(droneFilter);
      droneOsc2.connect(g2); g2.connect(droneFilter);
      droneSub.connect(gSub); gSub.connect(droneFilter);

      droneFilter.connect(droneGain);
      droneGain.connect(masterGain);

      droneOsc1.start();
      droneOsc2.start();
      droneSub.start();
      lfoOsc.start();
    }

    function updateMasterGain() {
      if (!ctx || !masterGain) return;
      const now = ctx.currentTime;
      const target = muted ? 0 : volume * 0.44;
      masterGain.gain.cancelScheduledValues(now);
      masterGain.gain.setTargetAtTime(target, now, 0.03);
    }

    function setPlaying(playing) {
      isPlaying = Boolean(playing);
      if (isRenderMode) return;
      if (isPlaying) {
        if (!ensureContext()) return;
        const now = ctx.currentTime;
        droneGain.gain.cancelScheduledValues(now);
        droneGain.gain.setTargetAtTime(0.38, now, 0.14);
      } else if (ctx && droneGain) {
        const now = ctx.currentTime;
        droneGain.gain.cancelScheduledValues(now);
        droneGain.gain.setTargetAtTime(0.0001, now, 0.08);
      }
    }

    function playPulse(accent) {
      if (isRenderMode || muted || !ctx || ctx.state !== 'running') return;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(accent ? baseFreq * 2.1 : baseFreq * 1.5, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 0.65, now + 0.14);
      gain.gain.setValueAtTime(accent ? 0.34 : 0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
      osc.connect(gain);
      gain.connect(masterGain);
      osc.start(now);
      osc.stop(now + 0.2);
    }

    const CUE_ALIASES = {
      tokamak: 'tokamak_charge', katana: 'sakura_blade', frost: 'crystal', void: 'domain_void',
      coin: 'coin_flip', spark: 'glitch', blood: 'domain_shrine', bsod: 'bsod_crash',
      slash: 'domain_shrine', gravity: 'gravity_drop'
    };

    function tone(freq, wave, t0, dur, peak, endFreq, atk) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = wave;
      o.frequency.setValueAtTime(freq, t0);
      if (endFreq) o.frequency.exponentialRampToValueAtTime(endFreq, t0 + dur);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + (atk || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g);
      g.connect(masterGain);
      o.start(t0);
      o.stop(t0 + dur + 0.03);
      return o;
    }

    function noiseHit(t0, dur, filterType, f0, f1, q, peak, shaper) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuffer;
      const f = ctx.createBiquadFilter();
      f.type = filterType;
      f.frequency.setValueAtTime(f0, t0);
      f.frequency.exponentialRampToValueAtTime(f1, t0 + dur);
      f.Q.value = q;
      const g = ctx.createGain();
      g.gain.setValueAtTime(peak, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      let tail = f;
      if (shaper) {
        tail.connect(shaper);
        tail = shaper;
      }
      tail.connect(g);
      g.connect(masterGain);
      src.start(t0);
      src.stop(t0 + dur + 0.02);
    }

    function playCue(type) {
      type = CUE_ALIASES[type] || type;
      if (isRenderMode || muted) return;
      if (!ensureContext() || ctx.state !== 'running') return;
      const now = ctx.currentTime;

      if (type === 'impact') {
        const sub = ctx.createOscillator();
        const subGain = ctx.createGain();
        sub.type = 'sine';
        sub.frequency.setValueAtTime(132, now);
        sub.frequency.exponentialRampToValueAtTime(32, now + 0.42);
        subGain.gain.setValueAtTime(0.88, now);
        subGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);
        sub.connect(subGain);
        subGain.connect(masterGain);
        sub.start(now);
        sub.stop(now + 0.58);

        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const nFilter = ctx.createBiquadFilter();
        nFilter.type = 'bandpass';
        nFilter.frequency.setValueAtTime(920, now);
        nFilter.frequency.exponentialRampToValueAtTime(180, now + 0.25);
        nFilter.Q.value = 1.4;
        const nGain = ctx.createGain();
        nGain.gain.setValueAtTime(0.38, now);
        nGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
        noise.connect(nFilter);
        nFilter.connect(nGain);
        nGain.connect(masterGain);
        noise.start(now);
        noise.stop(now + 0.3);
        return;
      }

      if (type === 'sweep') {
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const filter = ctx.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.setValueAtTime(220, now);
        filter.frequency.exponentialRampToValueAtTime(2600, now + 0.5);
        filter.Q.value = 3.5;
        const g = ctx.createGain();
        g.gain.setValueAtTime(0.001, now);
        g.gain.linearRampToValueAtTime(0.32, now + 0.46);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.56);
        noise.connect(filter);
        filter.connect(g);
        g.connect(masterGain);
        noise.start(now);
        noise.stop(now + 0.58);
        return;
      }

      if (type === 'clockwork') {
        [0, 0.14].forEach(function (offset, idx) {
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(idx === 0 ? 2250 : 2920, now + offset);
          osc.frequency.exponentialRampToValueAtTime(980, now + offset + 0.045);
          g.gain.setValueAtTime(0.36, now + offset);
          g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.075);
          osc.connect(g);
          g.connect(masterGain);
          osc.start(now + offset);
          osc.stop(now + offset + 0.085);
        });
        return;
      }

      if (type === 'glitch') {
        const noise = ctx.createBufferSource();
        noise.buffer = noiseBuffer;
        const bp = ctx.createBiquadFilter();
        bp.type = 'highpass';
        bp.frequency.setValueAtTime(1800, now);
        const ng = ctx.createGain();
        ng.gain.setValueAtTime(0.34, now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);
        noise.connect(bp); bp.connect(ng); ng.connect(masterGain);
        noise.start(now); noise.stop(now + 0.18);

        const sq = ctx.createOscillator();
        const sg = ctx.createGain();
        sq.type = 'square';
        sq.frequency.setValueAtTime(1320, now);
        sq.frequency.setValueAtTime(420, now + 0.045);
        sq.frequency.setValueAtTime(1680, now + 0.09);
        sg.gain.setValueAtTime(0.22, now);
        sg.gain.exponentialRampToValueAtTime(0.0001, now + 0.17);
        sq.connect(sg); sg.connect(masterGain);
        sq.start(now); sq.stop(now + 0.19);
        return;
      }

      if (type === 'plasma') {
        [110, 165, 221.5].forEach(function (freq) {
          const osc = ctx.createOscillator();
          const f = ctx.createBiquadFilter();
          const g = ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(freq, now);
          f.type = 'bandpass';
          f.frequency.setValueAtTime(260, now);
          f.frequency.exponentialRampToValueAtTime(1100, now + 0.32);
          f.Q.value = 4;
          g.gain.setValueAtTime(0.001, now);
          g.gain.linearRampToValueAtTime(0.22, now + 0.12);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.65);
          osc.connect(f); f.connect(g); g.connect(masterGain);
          osc.start(now); osc.stop(now + 0.68);
        });
        return;
      }

      if (type === 'crystal') {
        [587.33, 880, 1174.66, 1760].forEach(function (freq, idx) {
          const t0 = now + idx * 0.055;
          const osc = ctx.createOscillator();
          const g = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, t0);
          g.gain.setValueAtTime(0.22, t0);
          g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.45);
          osc.connect(g); g.connect(masterGain);
          osc.start(t0); osc.stop(t0 + 0.48);
        });
        return;
      }

      if (type === 'domain_void') {
        // Deep shimmering cosmic chord: detuned sine pairs + slow high shimmer
        [55, 82.41, 123.47, 164.81, 246.94].forEach(function (freq, i) {
          const t0 = now + i * 0.05;
          const a = tone(freq, 'sine', t0, 2.2, 0.2, null, 0.35);
          const b = tone(freq * 1.006, 'sine', t0, 2.2, 0.16, null, 0.4);
          a.detune.value = -6;
          b.detune.value = 8;
        });
        [987.77, 1318.51, 1975.53].forEach(function (freq, i) {
          tone(freq, 'triangle', now + 0.3 + i * 0.16, 1.5, 0.07, freq * 1.02, 0.4);
        });
        noiseHit(now, 1.4, 'bandpass', 300, 3200, 2.2, 0.12);
        return;
      }

      if (type === 'domain_shrine') {
        // Aggressive crimson slash percussion: 3 blade cuts + taiko thud
        [0, 0.11, 0.22].forEach(function (off, i) {
          noiseHit(now + off, 0.16, 'bandpass', 4200 - i * 600, 500, 1.8, 0.42);
          tone(220 - i * 30, 'sawtooth', now + off, 0.14, 0.12, 70, 0.004);
        });
        tone(96, 'sine', now, 0.5, 0.82, 38, 0.004);
        tone(64, 'sine', now + 0.22, 0.6, 0.7, 30, 0.004);
        return;
      }

      if (type === 'bsod_crash') {
        // Retro error chord (square dissonance) + bitcrushed glitch burst
        [392, 415.3, 523.25].forEach(function (freq) {
          tone(freq, 'square', now, 0.55, 0.16, null, 0.004);
        });
        tone(196, 'square', now + 0.58, 0.28, 0.14, null, 0.004);
        const crush = ctx.createWaveShaper();
        const curve = new Float32Array(257);
        for (let i = 0; i < 257; i++) {
          const x = (i / 256) * 2 - 1;
          curve[i] = Math.round(x * 3) / 3;
        }
        crush.curve = curve;
        noiseHit(now + 0.02, 0.5, 'highpass', 1400, 5200, 0.9, 0.38, crush);
        tone(1760, 'square', now + 0.3, 0.07, 0.12, 440, 0.002);
        tone(2093, 'square', now + 0.4, 0.07, 0.1, 330, 0.002);
        return;
      }

      if (type === 'sakura_blade') {
        // Sharp metallic katana ring: inharmonic partials + steel swish
        [1, 2.76, 5.4, 8.93].forEach(function (ratio, i) {
          tone(1568 * ratio, 'sine', now + 0.05, 1.1 - i * 0.18, 0.2 / (i + 1), null, 0.002);
        });
        noiseHit(now, 0.22, 'highpass', 2400, 9000, 0.8, 0.3);
        return;
      }

      if (type === 'tokamak_charge') {
        // Rising magnetic plasma swell
        const saw = ctx.createOscillator();
        const lp = ctx.createBiquadFilter();
        const g = ctx.createGain();
        saw.type = 'sawtooth';
        saw.frequency.setValueAtTime(70, now);
        saw.frequency.exponentialRampToValueAtTime(560, now + 1.2);
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(240, now);
        lp.frequency.exponentialRampToValueAtTime(3600, now + 1.2);
        lp.Q.value = 6;
        g.gain.setValueAtTime(0.0001, now);
        g.gain.linearRampToValueAtTime(0.34, now + 1.1);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 1.32);
        saw.connect(lp);
        lp.connect(g);
        g.connect(masterGain);
        saw.start(now);
        saw.stop(now + 1.36);
        tone(140, 'sine', now, 1.2, 0.3, 1120, 0.9);
        return;
      }

      if (type === 'gravity_drop') {
        // Black-hole pitch-dive sub
        tone(260, 'sine', now, 1.2, 0.8, 24, 0.01);
        tone(130, 'triangle', now, 1.0, 0.22, 30, 0.01);
        noiseHit(now, 1.0, 'lowpass', 3000, 90, 1.2, 0.26);
        return;
      }

      if (type === 'coin_flip') {
        // Bright metallic coin ping + spin shimmer
        tone(2093, 'sine', now, 0.5, 0.3, null, 0.002);
        tone(3136, 'sine', now + 0.09, 0.55, 0.26, null, 0.002);
        tone(4186, 'triangle', now + 0.14, 0.4, 0.12, null, 0.002);
        [0.22, 0.3, 0.37].forEach(function (off, i) {
          tone(3520 + i * 220, 'sine', now + off, 0.09, 0.14, null, 0.001);
        });
        return;
      }

      // Default 'chime': dark arcane minor chord
      [220, 261.63, 329.63, 493.88].forEach(function (freq, idx) {
        const t0 = now + idx * 0.035;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, t0);
        g.gain.setValueAtTime(0.18, t0);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.55);
        osc.connect(g); g.connect(masterGain);
        osc.start(t0); osc.stop(t0 + 0.58);
      });
    }

    function onTime(t) {
      if (isRenderMode) return;
      if (!isPlaying) {
        lastTime = t;
        lastBeatIdx = Math.floor(t * 2);
        return;
      }
      if (lastTime < 0 || t < lastTime) {
        lastTime = t - 0.001;
        lastBeatIdx = Math.floor(t * 2) - 1;
      }

      // Trigger rhythmic pulse every 0.5s
      const beatIdx = Math.floor(t * 2);
      if (beatIdx > lastBeatIdx) {
        playPulse(beatIdx % 4 === 0);
        lastBeatIdx = beatIdx;
      }

      // Trigger scene-synced cues crossed between (lastTime, t]
      for (let i = 0; i < cues.length; i++) {
        const c = cues[i];
        if (c.t > lastTime && c.t <= t) {
          playCue(c.type);
        }
      }
      lastTime = t;
    }

    function setMuted(nextMuted) {
      muted = Boolean(nextMuted);
      if (!muted) ensureContext();
      updateMasterGain();
    }

    function setVolume(v) {
      volume = Math.max(0, Math.min(1, Number(v) || 0));
      updateMasterGain();
    }

    function resetClock(t) {
      lastTime = typeof t === 'number' ? t : 0;
      lastBeatIdx = Math.floor(lastTime * 2);
    }

    // Unlock audio smoothly on first user interaction inside iframe/tab
    if (!isRenderMode && typeof global.addEventListener === 'function') {
      const unlockOnce = function () {
        if (!muted && isPlaying) {
          ensureContext();
          if (ctx && droneGain) {
            droneGain.gain.setTargetAtTime(0.38, ctx.currentTime, 0.12);
          }
        }
      };
      global.addEventListener('pointerdown', unlockOnce, { passive: true });
      global.addEventListener('keydown', unlockOnce, { passive: true });
    }

    return {
      unlock: ensureContext,
      setPlaying: setPlaying,
      onTime: onTime,
      resetClock: resetClock,
      playCue: playCue,
      setMuted: setMuted,
      isMuted: function () { return muted; },
      setVolume: setVolume,
      getVolume: function () { return volume; }
    };
  }

  global.ReelAudio = {
    create: createReelAudio
  };
})(window);

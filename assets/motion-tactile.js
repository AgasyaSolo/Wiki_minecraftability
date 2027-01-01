/* ==========================================================================
   INTELCORIA WIKI — TACTILE MOTION ENGINE
   Swiss Editorial x Linear Tactility
   - Magnetic cursor hairline spotlight (--mx / --my, desktop fine pointer)
   - Spring press feedback (.mt-pressed + crimson hairline flash)
   - Staggered reveal motion on view switch & scroll (WAAPI; never hides DOM)
   - Subtle debounced click SFX hook (120ms, zero double-firing)
   - Full prefers-reduced-motion respect
   ========================================================================== */
(function () {
  'use strict';

  if (window.__IntelcoriaMotionTactile) return;
  window.__IntelcoriaMotionTactile = true;

  var EASE_QUINT = 'cubic-bezier(0.22, 1, 0.36, 1)';
  var SPOT_SELECTOR = [
    '.card',
    '.portal-card',
    '.kit-card',
    '.rcard',
    '.ch-panel',
    '.faction-card',
    '.quiz-opt',
    '.ed-codex-skill',
    '.ed-hero-stage',
    '.ov-bcard',
    '.ov-fcard',
    '.ov-qs'
  ].join(', ');

  var AMBIENT_INTERACTIVE_SELECTOR = [
    'a',
    'button',
    '[role="tab"]',
    '[role="button"]',
    '.portal-card',
    '.kit-card',
    '.rcard',
    '.faction-card',
    '.ed-codex-skill',
    '.ov-bcard',
    '.ov-fcard',
    '.ov-tile',
    '.quiz-opt'
  ].join(', ');

  var PRESS_SELECTOR = [
    '.btn',
    '.nav-item',
    '.mobile-dock-btn',
    '.theme-btn',
    '.ms-top-btn',
    '.ed-sb-launch',
    '.sub-tab-btn',
    '.subtab-btn',
    '.filter-chip',
    '.roster-chip',
    '.seg-btn',
    '.heat-btn',
    '.ag-heat-btn',
    '.ag-hero-chip',
    '.ag-theme-btn',
    '.altar3d-pbtn',
    '.ch-btn',
    '.ch-tier-chip',
    '.ls-dc-tab',
    '.ls-dossier000-btn',
    '.quiz-opt',
    '.basin-chip',
    '.ing-brew-btn',
    '.portal-card',
    '.kit-card',
    '.rcard',
    '.heat-card',
    '.faction-card',
    '.ed-codex-skill'
  ].join(', ');

  var REVEAL_SELECTOR = [
    '.ed-hero-stage',
    '.portal-card',
    '.stat-card',
    '.kpi-card',
    '.card',
    '.kit-card',
    '.skill-card',
    '.rcard',
    '.heat-card',
    '.lore-card',
    '.alc-lore-card',
    '.mech-card',
    '.pouch-card',
    '.faction-card',
    '.ch-hud-banner',
    '.ch-panel',
    '.lore-chapter',
    '.altar3d-card',
    '.spotlight',
    '.sim-panel',
    '.quiz-card',
    '.quiz-res-card',
    '.ed-codex-skill'
  ].join(', ');

  var SFX_SELECTOR = [
    'button',
    '[role="tab"]',
    '.nav-item',
    '.sub-tab-btn',
    '.subtab-btn',
    '.filter-chip',
    '.roster-chip',
    '.seg-btn',
    '.heat-btn',
    '.altar3d-pbtn',
    '.ch-btn',
    '.ch-tier-chip',
    '.ls-dc-tab',
    '.quiz-opt',
    '.ag-heat-btn',
    '.ag-hero-chip',
    '.ag-theme-btn',
    '.theme-btn'
  ].join(', ');

  var SFX_SKIP_SELECTOR = [
    '.mobile-dock-btn',
    '.ms-top-btn',
    '#msSfxToggleBtn',
    '.ed-hero-reel-cta',
    '.ed-sb-launch',
    '.ed-dc-short-btn',
    '.ed-circle-cta',
    '.ls-dossier000-btn',
    '.ag-drink-btn',
    '.ag-dossier-btn',
    '.ag-jump-btn',
    '[data-sfx]',
    '[data-sfx-bound]'
  ].join(', ');

  var reducedMotionMQ = window.matchMedia
    ? window.matchMedia('(prefers-reduced-motion: reduce)')
    : null;
  var finePointerMQ = window.matchMedia
    ? window.matchMedia('(hover: hover) and (pointer: fine)')
    : null;

  function prefersReducedMotion() {
    return Boolean(reducedMotionMQ && reducedMotionMQ.matches);
  }

  function hasFinePointer() {
    return Boolean(finePointerMQ && finePointerMQ.matches);
  }

  function isLightModeSurface(el) {
    if (!el || !el.closest) return false;
    return Boolean(
      el.closest('#view-alchemy.ag-theme-parchment') ||
      el.closest('.ed-poster.theme-paper')
    );
  }

  /* --------------------------------------------------------------------------
     1. MAGNETIC CURSOR HAIRLINE HIGHLIGHT (rAF-throttled, scroll-locked)
     -------------------------------------------------------------------------- */
  var activeSpotEl = null;
  var pendingSpotTarget = null;
  var pendingSpotFromScroll = false;
  var lastClientX = -9999;
  var lastClientY = -9999;
  var hasPointer = false;
  var pointerActive = false;
  var spotRafId = 0;

  function clearSpot() {
    if (activeSpotEl) {
      activeSpotEl.classList.remove('mt-spot-active');
      activeSpotEl = null;
    }
  }

  function flushSpot() {
    spotRafId = 0;
    if (!hasPointer || !pointerActive || prefersReducedMotion() || !hasFinePointer()) {
      clearSpot();
      return;
    }

    var baseEl = pendingSpotFromScroll
      ? document.elementFromPoint(lastClientX, lastClientY)
      : pendingSpotTarget;
    pendingSpotTarget = null;
    pendingSpotFromScroll = false;

    var target = baseEl && baseEl.closest ? baseEl.closest(SPOT_SELECTOR) : null;
    if (!target || isLightModeSurface(target)) {
      clearSpot();
      return;
    }

    var rect = target.getBoundingClientRect();
    if (
      !rect.width ||
      !rect.height ||
      lastClientX < rect.left - 2 ||
      lastClientX > rect.right + 2 ||
      lastClientY < rect.top - 2 ||
      lastClientY > rect.bottom + 2
    ) {
      clearSpot();
      return;
    }

    if (activeSpotEl && activeSpotEl !== target) {
      activeSpotEl.classList.remove('mt-spot-active');
    }
    activeSpotEl = target;

    var mx = lastClientX - rect.left;
    var my = lastClientY - rect.top;
    target.style.setProperty('--mx', mx.toFixed(1) + 'px');
    target.style.setProperty('--my', my.toFixed(1) + 'px');
    target.classList.add('mt-spot-active');
  }

  function scheduleSpotFromScroll() {
    if (!hasPointer || !pointerActive || prefersReducedMotion() || !hasFinePointer()) {
      return;
    }
    pendingSpotFromScroll = true;
    if (!spotRafId) {
      spotRafId = window.requestAnimationFrame(flushSpot);
    }
  }

  function bindSpotlight() {
    document.addEventListener(
      'pointermove',
      function (evt) {
        if (evt.pointerType === 'touch' || prefersReducedMotion() || !hasFinePointer()) {
          return;
        }
        lastClientX = evt.clientX;
        lastClientY = evt.clientY;
        hasPointer = true;
        pointerActive = true;
        pendingSpotTarget = evt.target;
        pendingSpotFromScroll = false;
        if (!spotRafId) {
          spotRafId = window.requestAnimationFrame(flushSpot);
        }
      },
      { passive: true }
    );

    document.documentElement.addEventListener(
      'pointerleave',
      function () {
        pointerActive = false;
        clearSpot();
      },
      { passive: true }
    );
    window.addEventListener(
      'blur',
      function () {
        pointerActive = false;
        clearSpot();
      },
      { passive: true }
    );
    document.addEventListener(
      'pointerdown',
      function (evt) {
        if (evt.pointerType === 'touch') {
          pointerActive = false;
          clearSpot();
        }
      },
      { passive: true }
    );
    window.addEventListener('scroll', scheduleSpotFromScroll, { passive: true, capture: true });
    window.addEventListener('wheel', scheduleSpotFromScroll, { passive: true });
    window.addEventListener('resize', scheduleSpotFromScroll, { passive: true });
  }

  /* --------------------------------------------------------------------------
     1B. SOFT SITE-WIDE AMBIENT CURSOR GLOW (#mtAmbientCursor, 0% idle CPU)
     -------------------------------------------------------------------------- */
  var ambientEl = null;
  var ambRafId = 0;
  var ambTargetX = -999;
  var ambTargetY = -999;
  var ambCurX = -999;
  var ambCurY = -999;
  var ambInitialized = false;

  function hideAmbient() {
    if (ambientEl) {
      ambientEl.classList.remove('is-visible', 'is-interactive');
    }
  }

  function stepAmbient() {
    ambRafId = 0;
    if (!ambientEl || prefersReducedMotion() || !hasFinePointer()) return;
    var dx = ambTargetX - ambCurX;
    var dy = ambTargetY - ambCurY;
    var dist = Math.hypot(dx, dy);
    if (dist < 0.35) {
      ambCurX = ambTargetX;
      ambCurY = ambTargetY;
      ambientEl.style.transform =
        'translate3d(' + ambCurX.toFixed(1) + 'px, ' + ambCurY.toFixed(1) + 'px, 0)';
      return;
    }
    ambCurX += dx * 0.16;
    ambCurY += dy * 0.16;
    ambientEl.style.transform =
      'translate3d(' + ambCurX.toFixed(1) + 'px, ' + ambCurY.toFixed(1) + 'px, 0)';
    ambRafId = window.requestAnimationFrame(stepAmbient);
  }

  function bindAmbientCursor() {
    if (!hasFinePointer() || prefersReducedMotion()) return;
    if (!document.body || document.getElementById('mtAmbientCursor')) return;

    ambientEl = document.createElement('div');
    ambientEl.id = 'mtAmbientCursor';
    ambientEl.className = 'mt-ambient-cursor';
    ambientEl.setAttribute('aria-hidden', 'true');
    document.body.appendChild(ambientEl);

    document.addEventListener(
      'pointermove',
      function (evt) {
        if (evt.pointerType === 'touch' || prefersReducedMotion() || !hasFinePointer()) {
          hideAmbient();
          return;
        }
        ambTargetX = evt.clientX;
        ambTargetY = evt.clientY;
        if (!ambInitialized) {
          ambCurX = ambTargetX;
          ambCurY = ambTargetY;
          ambInitialized = true;
          ambientEl.style.transform =
            'translate3d(' + ambCurX.toFixed(1) + 'px, ' + ambCurY.toFixed(1) + 'px, 0)';
        }

        var onLight = isLightModeSurface(evt.target);
        ambientEl.classList.toggle('is-visible', !onLight);
        var isInteractive = Boolean(
          evt.target && evt.target.closest && evt.target.closest(AMBIENT_INTERACTIVE_SELECTOR)
        );
        ambientEl.classList.toggle('is-interactive', isInteractive && !onLight);

        if (!ambRafId) {
          ambRafId = window.requestAnimationFrame(stepAmbient);
        }
      },
      { passive: true }
    );

    document.addEventListener(
      'scroll',
      function () {
        if (!pointerActive || !ambientEl) return;
        var under = document.elementFromPoint(lastClientX, lastClientY);
        if (!under) return;
        var onLight = isLightModeSurface(under);
        ambientEl.classList.toggle('is-visible', !onLight);
        var isInteractive = Boolean(under.closest && under.closest(AMBIENT_INTERACTIVE_SELECTOR));
        ambientEl.classList.toggle('is-interactive', isInteractive && !onLight);
      },
      { passive: true, capture: true }
    );

    document.documentElement.addEventListener('pointerleave', hideAmbient, { passive: true });
    document.addEventListener('mouseleave', hideAmbient, { passive: true });
    window.addEventListener('blur', hideAmbient, { passive: true });
    document.addEventListener(
      'pointerdown',
      function (evt) {
        if (evt.pointerType === 'touch') hideAmbient();
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     2. SPRING PRESS FEEDBACK (.mt-pressed)
     -------------------------------------------------------------------------- */
  var pressTimers = typeof WeakMap === 'function' ? new WeakMap() : null;

  function triggerPress(el) {
    if (!el || prefersReducedMotion()) return;
    if (el.disabled || el.getAttribute('aria-disabled') === 'true') return;

    el.classList.remove('mt-pressed');
    // Force micro-restart only when already pressed rapidly
    void el.offsetWidth;
    el.classList.add('mt-pressed');

    if (pressTimers) {
      var prev = pressTimers.get(el);
      if (prev) clearTimeout(prev);
      pressTimers.set(
        el,
        setTimeout(function () {
          el.classList.remove('mt-pressed');
          pressTimers.delete(el);
        }, 260)
      );
    } else {
      setTimeout(function () {
        el.classList.remove('mt-pressed');
      }, 260);
    }
  }

  function bindPressFeedback() {
    document.addEventListener(
      'pointerdown',
      function (evt) {
        if (evt.button !== undefined && evt.button > 0) return;
        var target = evt.target && evt.target.closest ? evt.target.closest(PRESS_SELECTOR) : null;
        if (!target) return;
        triggerPress(target);
      },
      { passive: true }
    );
  }

  /* --------------------------------------------------------------------------
     3. STAGGERED REVEAL MOTION (WAAPI — elements are NEVER hidden at opacity 0)
     -------------------------------------------------------------------------- */
  var scrollObserver = null;
  var lastViewSignature = '';
  var lastViewRevealAt = 0;
  var pendingRevealRaf = 0;
  var revealedSet = typeof WeakSet === 'function' ? new WeakSet() : null;

  function canAnimateWAAPI(el) {
    return Boolean(el && typeof el.animate === 'function' && !prefersReducedMotion());
  }

  function runReveal(el, delayMs, durationMs) {
    if (!canAnimateWAAPI(el)) return;
    try {
      el.animate(
        [
          { opacity: 0.14, transform: 'translate3d(0, 10px, 0)' },
          { opacity: 1, transform: 'translate3d(0, 0, 0)' }
        ],
        {
          duration: durationMs || 320,
          delay: delayMs || 0,
          easing: EASE_QUINT,
          fill: 'backwards'
        }
      );
    } catch (_) {
      // Element stays fully visible via native opacity: 1
    }
  }

  function isElementVisible(el) {
    if (!el || !el.getBoundingClientRect) return false;
    var r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  }

  function isInViewport(el) {
    var r = el.getBoundingClientRect();
    var vh = window.innerHeight || document.documentElement.clientHeight || 900;
    return r.top < vh * 0.98 && r.bottom > -20;
  }

  function getScrollObserver() {
    if (scrollObserver || typeof window.IntersectionObserver !== 'function') {
      return scrollObserver;
    }
    scrollObserver = new window.IntersectionObserver(
      function (entries) {
        if (prefersReducedMotion()) return;
        var batchIdx = 0;
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var el = entry.target;
          scrollObserver.unobserve(el);
          if (revealedSet && revealedSet.has(el)) return;
          if (revealedSet) revealedSet.add(el);
          var delay = Math.min(batchIdx, 6) * 32;
          batchIdx += 1;
          runReveal(el, delay, 280);
        });
      },
      {
        threshold: 0.05,
        rootMargin: '0px 0px -20px 0px'
      }
    );
    return scrollObserver;
  }

  function collectRevealTargets(container) {
    if (!container) return [];
    var all = container.querySelectorAll(REVEAL_SELECTOR);
    var out = [];
    for (var i = 0; i < all.length; i++) {
      var el = all[i];
      // Skip nested items inside a hidden panel
      if (!isElementVisible(el)) continue;
      // Avoid animating cards inside cards simultaneously (keep top-level crisp)
      if (el.parentElement && el.parentElement.closest(REVEAL_SELECTOR)) continue;
      out.push(el);
    }
    return out;
  }

  function revealContainer(container, signature) {
    if (!container || prefersReducedMotion()) return;

    var now = Date.now();
    if (signature && signature === lastViewSignature && now - lastViewRevealAt < 220) {
      return;
    }
    lastViewSignature = signature || '';
    lastViewRevealAt = now;

    var targets = collectRevealTargets(container);
    var obs = getScrollObserver();
    if (obs) obs.disconnect();

    var aboveCount = 0;
    for (var i = 0; i < targets.length; i++) {
      var el = targets[i];
      if (isInViewport(el)) {
        if (revealedSet) revealedSet.add(el);
        if (aboveCount < 14) {
          runReveal(el, Math.min(aboveCount, 8) * 34, 320);
          aboveCount += 1;
        }
      } else if (obs && i < 64) {
        if (revealedSet && !revealedSet.has(el)) {
          obs.observe(el);
        } else if (!revealedSet) {
          obs.observe(el);
        }
      }
    }
  }

  function getActiveView() {
    return document.querySelector('#mainPane .view.active');
  }

  function scheduleActiveViewReveal(forceSig) {
    if (pendingRevealRaf) return;
    pendingRevealRaf = window.requestAnimationFrame(function () {
      pendingRevealRaf = 0;
      var active = getActiveView();
      if (!active) return;
      revealContainer(active, forceSig || active.id || 'active');
    });
  }

  function wrapGoView() {
    if (typeof window.goView !== 'function' || window.goView._mtWrapped) return;
    var orig = window.goView;
    var wrapped = function (viewId) {
      var res = orig.apply(this, arguments);
      var target = viewId ? document.getElementById('view-' + viewId) : getActiveView();
      if (target) {
        window.requestAnimationFrame(function () {
          revealContainer(target, 'view-' + (viewId || target.id));
        });
      }
      return res;
    };
    wrapped._mtWrapped = true;
    wrapped._msWrapped = Boolean(orig._msWrapped);
    window.goView = wrapped;
  }

  function observeViewMutations() {
    var mainPane = document.getElementById('mainPane');
    if (!mainPane || !window.MutationObserver || mainPane.dataset.mtObserved === '1') return;
    mainPane.dataset.mtObserved = '1';

    var mo = new window.MutationObserver(function (mutations) {
      for (var i = 0; i < mutations.length; i++) {
        var el = mutations[i].target;
        if (!el || !el.classList) continue;
        if (el.classList.contains('view') && el.classList.contains('active')) {
          scheduleActiveViewReveal(el.id);
          return;
        }
        if (el.classList.contains('alc-panel') && el.classList.contains('active')) {
          revealContainer(el, el.id || 'alc-panel');
          return;
        }
      }
    });

    mo.observe(mainPane, {
      subtree: true,
      attributes: true,
      attributeFilter: ['class']
    });
  }

  /* --------------------------------------------------------------------------
     4. SUBTLE TACTILE SFX HOOK (120ms debounce, avoids double-firing)
     -------------------------------------------------------------------------- */
  var lastSfxAt = 0;

  function spyIntelcoriaSFX() {
    var api = window.IntelcoriaSFX;
    if (!api || typeof api.play !== 'function' || api.play._mtSpy) return;
    try {
      var origPlay = api.play;
      var spy = function () {
        lastSfxAt = Date.now();
        return origPlay.apply(this, arguments);
      };
      spy._mtSpy = true;
      api.play = spy;
    } catch (_) {
      // Non-writable API — fall back to skip-selector guard + debounce
    }
  }

  function hasInlineSfx(el) {
    var attr = el.getAttribute && el.getAttribute('onclick');
    return Boolean(attr && attr.indexOf('IntelcoriaSFX') !== -1);
  }

  function bindTactileSFX() {
    document.addEventListener('click', function (evt) {
      var api = window.IntelcoriaSFX;
      if (!api || typeof api.play !== 'function') return;
      if (typeof api.isEnabled === 'function' && !api.isEnabled()) return;

      spyIntelcoriaSFX();

      var target = evt.target && evt.target.closest ? evt.target.closest(SFX_SELECTOR) : null;
      if (!target) return;
      if (target.disabled || target.getAttribute('aria-disabled') === 'true') return;
      if (target.matches(SFX_SKIP_SELECTOR) || target.closest(SFX_SKIP_SELECTOR)) return;
      if (hasInlineSfx(target)) return;

      var now = Date.now();
      if (now - lastSfxAt < 120) return;
      lastSfxAt = now;

      try {
        api.play('click');
      } catch (_) {}
    });
  }

  /* --------------------------------------------------------------------------
     5. BOOTSTRAP
     -------------------------------------------------------------------------- */
  function init() {
    bindSpotlight();
    bindAmbientCursor();
    bindPressFeedback();
    bindTactileSFX();
    wrapGoView();
    observeViewMutations();
    spyIntelcoriaSFX();
    scheduleActiveViewReveal('boot');

    // Re-check wrappers once deferred scripts finish bootstrapping
    setTimeout(function () {
      wrapGoView();
      observeViewMutations();
      spyIntelcoriaSFX();
    }, 400);

    if (reducedMotionMQ && typeof reducedMotionMQ.addEventListener === 'function') {
      reducedMotionMQ.addEventListener('change', function () {
        if (prefersReducedMotion()) {
          clearSpot();
          hideAmbient();
        }
      });
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

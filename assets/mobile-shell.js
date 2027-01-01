/* ==========================================================================
   INTELCORIA WIKI — MOBILE SHELL & BOTTOM THUMB DOCK
   Injects fixed bottom navigation (<=960px), enhances .mobile-bar with
   Cinema Theater + SFX toggles, syncs active tab state, and closes drawer
   on mobile navigation.
   ========================================================================== */
(function () {
  'use strict';

  const DOCK_ITEMS = [
    {
      view: 'overview',
      label: 'Обзор',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/></svg>'
    },
    {
      view: 'kits',
      label: 'Киты',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2 15 8l6 1-4.5 4.5L17.5 20 12 17l-5.5 3 1-6.5L3 9l6-1z"/></svg>'
    },
    {
      view: 'alchemy',
      label: 'Алхимия',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 3h6M10 3v5.5L4.5 18a2 2 0 0 0 1.7 3h11.6a2 2 0 0 0 1.7-3L14 8.5V3"/></svg>'
    },
    {
      view: 'combat',
      label: 'Бой',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>'
    },
    {
      view: 'lore',
      label: 'Лор',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M2 4h7a4 4 0 0 1 4 4v12a3 3 0 0 0-3-3H2z"/><path d="M22 4h-7a4 4 0 0 0-4 4v12a3 3 0 0 1 3-3h8z"/></svg>'
    },
    {
      more: true,
      label: 'Ещё',
      svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>'
    }
  ];

  function closeSidebarDrawer() {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sbBackdrop');
    if (sb) sb.classList.remove('open');
    if (bd) bd.classList.remove('open');
  }

  function toggleSidebarDrawer() {
    const sb = document.getElementById('sidebar');
    const bd = document.getElementById('sbBackdrop');
    if (!sb) return;
    const willOpen = !sb.classList.contains('open');
    sb.classList.toggle('open', willOpen);
    if (bd) bd.classList.toggle('open', willOpen);
  }

  function getActiveViewId() {
    const active = document.querySelector('#mainPane .view.active');
    if (!active || !active.id) return 'overview';
    return active.id.replace(/^view-/, '');
  }

  function syncDockActive(viewId) {
    const dock = document.getElementById('mobileDock');
    if (!dock) return;
    const current = viewId || getActiveViewId();
    const isSecondary = current === 'progression' || current === 'quiz';
    dock.querySelectorAll('.mobile-dock-btn').forEach((btn) => {
      if (btn.hasAttribute('data-dock-more')) {
        btn.classList.toggle('active', isSecondary);
      } else {
        btn.classList.toggle('active', btn.getAttribute('data-dock-view') === current);
      }
    });
  }

  function isSfxEnabled() {
    if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.isEnabled === 'function') {
      return Boolean(window.IntelcoriaSFX.isEnabled());
    }
    try {
      return localStorage.getItem('intelcoria_sfx_v1') !== '0';
    } catch (_) {
      return true;
    }
  }

  function syncSfxButton(btn) {
    if (!btn) return;
    const on = isSfxEnabled();
    btn.classList.toggle('is-muted', !on);
    btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    btn.setAttribute('aria-label', on ? 'Выключить звук интерфейса' : 'Включить звук интерфейса');
    btn.textContent = on ? '🔊' : '🔇';
  }

  function buildMobileTopActions() {
    const bar = document.querySelector('.mobile-bar');
    if (!bar || bar.querySelector('.ms-top-actions')) return;

    const wrap = document.createElement('div');
    wrap.className = 'ms-top-actions';

    const cinemaBtn = document.createElement('button');
    cinemaBtn.type = 'button';
    cinemaBtn.className = 'ms-top-btn is-cinema';
    cinemaBtn.setAttribute('aria-label', 'Открыть Кинотеатр HyperFrames');
    cinemaBtn.title = 'Кинотеатр HyperFrames';
    cinemaBtn.textContent = '▶';
    cinemaBtn.addEventListener('click', () => {
      closeSidebarDrawer();
      if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.play === 'function') {
        window.IntelcoriaSFX.play('click');
      }
      if (typeof window.openHyperFramesTheater === 'function') {
        window.openHyperFramesTheater('trailer');
      } else {
        window.open('hyperframes-reel/index.html', '_blank', 'noopener');
      }
    });

    const sfxBtn = document.createElement('button');
    sfxBtn.type = 'button';
    sfxBtn.className = 'ms-top-btn';
    sfxBtn.id = 'msSfxToggleBtn';
    syncSfxButton(sfxBtn);
    sfxBtn.addEventListener('click', () => {
      if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.toggle === 'function') {
        window.IntelcoriaSFX.toggle();
      } else {
        try {
          const next = isSfxEnabled() ? '0' : '1';
          localStorage.setItem('intelcoria_sfx_v1', next);
        } catch (_) {}
      }
      syncSfxButton(sfxBtn);
    });

    wrap.appendChild(cinemaBtn);
    wrap.appendChild(sfxBtn);
    bar.appendChild(wrap);
  }

  function buildMobileDock() {
    if (document.getElementById('mobileDock')) return;

    const nav = document.createElement('nav');
    nav.id = 'mobileDock';
    nav.className = 'mobile-dock';
    nav.setAttribute('aria-label', 'Быстрая навигация');

    DOCK_ITEMS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mobile-dock-btn';
      if (item.more) {
        btn.setAttribute('data-dock-more', '1');
        btn.setAttribute('aria-label', 'Открыть все разделы');
      } else {
        btn.setAttribute('data-dock-view', item.view);
      }
      btn.innerHTML = item.svg + '<span>' + item.label + '</span>';

      btn.addEventListener('click', () => {
        if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.play === 'function') {
          window.IntelcoriaSFX.play('click');
        }
        if (item.more) {
          toggleSidebarDrawer();
          return;
        }
        closeSidebarDrawer();
        if (typeof window.goView === 'function') {
          window.goView(item.view);
        }
        syncDockActive(item.view);
        try {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        } catch (_) {
          window.scrollTo(0, 0);
        }
      });

      nav.appendChild(btn);
    });

    document.body.appendChild(nav);
    syncDockActive();
  }

  function updateStaleFooterMeta() {
    const meta = document.querySelector('.sb-meta');
    if (!meta) return;
    const spans = meta.querySelectorAll('span');
    spans.forEach((sp) => {
      if (sp.textContent && sp.textContent.indexOf('0 iframe') !== -1) {
        sp.textContent = 'MC 26.3 · HyperFrames';
      }
    });
  }

  function bindDrawerAutoClose() {
    const sb = document.getElementById('sidebar');
    if (!sb || sb.dataset.msBound === '1') return;
    sb.dataset.msBound = '1';
    sb.addEventListener('click', (e) => {
      if (window.innerWidth > 960) return;
      const target = e.target.closest('.nav-item, .sb-kit-btn, .sb-sub-btn, .ed-sb-launch');
      if (target) {
        setTimeout(closeSidebarDrawer, 40);
      }
    });
  }

  function bindGoViewSync() {
    if (typeof window.goView === 'function' && !window.goView._msWrapped) {
      const origGoView = window.goView;
      const wrapped = function (viewId, skipHash) {
        const res = origGoView.apply(this, arguments);
        syncDockActive(viewId);
        return res;
      };
      wrapped._msWrapped = true;
      window.goView = wrapped;
    }

    const mainPane = document.getElementById('mainPane');
    if (mainPane && window.MutationObserver && mainPane.dataset.msObserved !== '1') {
      mainPane.dataset.msObserved = '1';
      new MutationObserver(() => {
        syncDockActive();
      }).observe(mainPane, {
        subtree: true,
        attributes: true,
        attributeFilter: ['class']
      });
    }
  }

  function init() {
    buildMobileTopActions();
    buildMobileDock();
    updateStaleFooterMeta();
    bindDrawerAutoClose();
    bindGoViewSync();
    syncDockActive();
    // Re-sync SFX button once editorial.js finishes initializing IntelcoriaSFX
    setTimeout(() => {
      syncSfxButton(document.getElementById('msSfxToggleBtn'));
      bindGoViewSync();
      syncDockActive();
    }, 350);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

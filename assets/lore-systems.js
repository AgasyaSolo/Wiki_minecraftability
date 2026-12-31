/* ==========================================================================
   INTELCORIA WIKI — WAVE 2 LORE & INTERACTIVE SYSTEMS
   Modular script: assets/lore-systems.js
   1. Archive Decryption Progress (X / 17) + Reader Badges + Dossier 000 Modal
   2. 3-Way Domain Clash Interactive Panel (Gojo vs Yuji vs Glitch + BSOD)
   3. 3D Graph Faction Filter + BFS Shortest Path (A -> B)
   4. Editorial Showcase of 7 Alchemy v4.0 Artifacts (Obsidian / Paper Zine)
   ========================================================================== */

(function initIntelcoriaLoreSystems() {
  'use strict';

  const STORAGE_DECRYPT_KEY = 'intelcoria_decrypted_v1';
  const STORAGE_ZINE_THEME_KEY = 'intelcoria_ed_zine_theme';
  const PILLARS = ['sideros', 'agasya', 'abilier', 'caster'];

  /* ------------------------------------------------------------------------
     HELPERS
     ------------------------------------------------------------------------ */
  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function playSfx(name) {
    try {
      if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.play === 'function') {
        window.IntelcoriaSFX.play(name);
      }
    } catch (_) {}
  }

  function notifyToast(msg) {
    if (typeof window.showLoreToast === 'function') {
      window.showLoreToast(msg);
      return;
    }
    const el = document.getElementById('loreToast');
    if (el) {
      el.textContent = msg;
      el.classList.add('show');
      clearTimeout(el._lsTimer);
      el._lsTimer = setTimeout(() => el.classList.remove('show'), 2800);
    }
  }

  function getKitsList() {
    return (typeof KITS !== 'undefined' && Array.isArray(KITS)) ? KITS : [];
  }

  function getDossierMap() {
    return (typeof LORE_DOSSIER !== 'undefined' && LORE_DOSSIER) ? LORE_DOSSIER : {};
  }

  function getFactionsList() {
    return (typeof LORE_FACTIONS !== 'undefined' && Array.isArray(LORE_FACTIONS)) ? LORE_FACTIONS : [];
  }

  function getValidTags() {
    const dKeys = Object.keys(getDossierMap());
    if (dKeys.length) return dKeys;
    return getKitsList().map((k) => k.tag);
  }

  function loadDecryptedSet() {
    const valid = new Set(getValidTags());
    try {
      const raw = localStorage.getItem(STORAGE_DECRYPT_KEY);
      if (!raw) return new Set();
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return new Set();
      return new Set(arr.filter((t) => typeof t === 'string' && valid.has(t)));
    } catch (_) {
      return new Set();
    }
  }

  function saveDecryptedSet(set) {
    try {
      localStorage.setItem(STORAGE_DECRYPT_KEY, JSON.stringify(Array.from(set)));
    } catch (_) {}
  }

  function jumpToKit(tag) {
    if (!tag) return;
    if (typeof window.goView === 'function') window.goView('kits');
    if (typeof window.selectKit === 'function') window.selectKit(tag);
  }

  /* ========================================================================
     SYSTEM 1: ARCHIVE PROGRESS BAR (X / 17) + BADGES + DOSSIER 000 MODAL
     ======================================================================== */
  let decryptedSet = new Set();

  function detectTagFromSecretNode(btn) {
    const dossier = getDossierMap();
    const wrap = btn && btn.closest ? btn.closest('.hd-secret') : null;
    const btnText = btn ? (btn.textContent || '') : '';
    const bodyEl = wrap ? wrap.querySelector('.hd-secret-body') : null;
    const bodyText = bodyEl ? (bodyEl.textContent || '') : '';

    // 1. Exact match by secretCode (e.g. "АРХИВ // 001-Δ")
    for (const [tag, data] of Object.entries(dossier)) {
      if (data && data.secretCode && btnText.includes(data.secretCode)) {
        return tag;
      }
    }
    // 2. Exact match by secret text prefix
    for (const [tag, data] of Object.entries(dossier)) {
      if (data && data.secret && bodyText.includes(data.secret.slice(0, 32))) {
        return tag;
      }
    }
    // 3. Fallback: data attribute or current kit name in #heroShowcase
    const kitAttr = btn && btn.closest ? btn.closest('[data-kit-tag]') : null;
    if (kitAttr) return kitAttr.getAttribute('data-kit-tag');
    return null;
  }

  function detectTagFromRandomBox() {
    const box = document.getElementById('randomSecretBox');
    if (!box) return null;
    const html = box.innerHTML || '';
    const match = html.match(/selectKit\(['"]([a-z0-9_-]+)['"]\)/i);
    if (match && match[1]) return match[1];
    const dossier = getDossierMap();
    const text = box.textContent || '';
    for (const [tag, data] of Object.entries(dossier)) {
      if (data && data.secretCode && text.includes(data.secretCode)) {
        return tag;
      }
    }
    return null;
  }

  function recordDecrypted(tag, opts) {
    const options = opts || {};
    const valid = new Set(getValidTags());
    if (!tag || !valid.has(tag)) return false;

    const total = valid.size || 17;
    const prevCount = decryptedSet.size;
    const isNew = !decryptedSet.has(tag);

    if (isNew) {
      decryptedSet.add(tag);
      saveDecryptedSet(decryptedSet);
    }

    if (!options.silentSfx) {
      playSfx('decrypt');
    }

    renderArchiveBar();

    if (isNew) {
      const kit = getKitsList().find((k) => k.tag === tag);
      const name = kit ? kit.name : tag;
      if (prevCount < total && decryptedSet.size >= total) {
        notifyToast('🔓 17/17! ДОСЬЕ 000 РАЗБЛОКИРОВАНО — Внешний Наблюдатель подтверждён!');
        setTimeout(() => openDossier000Modal(), 450);
      } else {
        notifyToast(`🔓 Секрет расшифрован: ${name} (${decryptedSet.size} / ${total})`);
      }
    }
    return isNew;
  }

  function wrapSecretTriggers() {
    // Wrap window.toggleSecretNote
    if (typeof window.toggleSecretNote === 'function' && !window.toggleSecretNote._lsWrapped) {
      const origToggle = window.toggleSecretNote;
      const wrappedToggle = function wrappedToggleSecretNote(btn) {
        const res = origToggle.apply(this, arguments);
        try {
          const wrap = btn && btn.closest ? btn.closest('.hd-secret') : null;
          const isOpen = wrap ? wrap.classList.contains('open') : true;
          if (isOpen) {
            const tag = detectTagFromSecretNode(btn);
            if (tag) {
              recordDecrypted(tag);
            } else {
              playSfx('decrypt');
            }
          }
        } catch (_) {}
        return res;
      };
      wrappedToggle._lsWrapped = true;
      window.toggleSecretNote = wrappedToggle;
    }

    // Wrap window.openRandomSecret
    if (typeof window.openRandomSecret === 'function' && !window.openRandomSecret._lsWrapped) {
      const origRandom = window.openRandomSecret;
      const wrappedRandom = function wrappedOpenRandomSecret() {
        const res = origRandom.apply(this, arguments);
        try {
          const tag = detectTagFromRandomBox();
          if (tag) {
            recordDecrypted(tag);
          } else {
            playSfx('decrypt');
          }
        } catch (_) {}
        return res;
      };
      wrappedRandom._lsWrapped = true;
      window.openRandomSecret = wrappedRandom;
    }
  }

  function ensureArchiveBarMount() {
    const loreBook = document.getElementById('loreBookPane');
    if (!loreBook) return null;
    let bar = document.getElementById('lsArchiveBar');
    if (bar) return bar;

    bar = document.createElement('section');
    bar.id = 'lsArchiveBar';
    bar.className = 'ls-archive-bar';
    bar.setAttribute('aria-label', 'Прогресс расшифровки Архива Интелкории');

    const quickActions = loreBook.querySelector('.lore-quick-actions');
    if (quickActions) {
      quickActions.insertAdjacentElement('afterend', bar);
    } else {
      loreBook.prepend(bar);
    }
    return bar;
  }

  function renderArchiveBar() {
    const bar = ensureArchiveBarMount();
    if (!bar) return;

    const tags = getValidTags();
    const total = tags.length || 17;
    const count = decryptedSet.size;
    const pct = Math.min(100, Math.round((count / total) * 100));
    const complete = count >= total;

    const hasRiftWitness = count >= 3;
    const hasTetrarchy = PILLARS.every((p) => decryptedSet.has(p));
    const hasArchivist = count >= 10;

    bar.classList.toggle('is-complete', complete);

    const kits = getKitsList();
    const pipsHtml = tags.map((tag, idx) => {
      const kit = kits.find((k) => k.tag === tag);
      const name = kit ? kit.name : tag;
      const color = kit ? kit.color : '#f4c542';
      const done = decryptedSet.has(tag);
      const num = String(idx + 1).padStart(2, '0');
      return `<button type="button" class="ls-pip ${done ? 'done' : ''}" style="--kc:${escHtml(color)}" data-ls-jump="${escHtml(tag)}" title="${escHtml(name)} — ${done ? 'Расшифровано ✓' : 'Нажми, чтобы открыть досье героя'}">${done ? '✓' : num}</button>`;
    }).join('');

    bar.innerHTML = `
      <div class="ls-archive-top">
        <div class="ls-archive-title-wrap">
          <span class="ls-archive-kicker">АРХИВ ПРОГРЕССА &bull; ПРОТОКОЛ РАСШИФРОВКИ</span>
          <div class="ls-archive-heading">
            <span>Расшифровано секретов Архива:</span>
            <span class="ls-archive-count">${count} / ${total}</span>
          </div>
        </div>
        <button type="button" class="ls-dossier000-btn ${complete ? 'unlocked' : ''}" id="lsDossier000Btn">
          <span>${complete ? '🔓' : '🔒'}</span>
          <span>${complete ? '[ДОСЬЕ 000] ОТКРЫТЬ' : `[ДОСЬЕ 000] (${count}/${total})`}</span>
        </button>
      </div>

      <div class="ls-progress-track" role="progressbar" aria-valuenow="${count}" aria-valuemin="0" aria-valuemax="${total}">
        <div class="ls-progress-fill" style="width:${pct}%"></div>
      </div>

      <div class="ls-archive-pips" aria-label="Статус 17 секретов чемпионов">
        ${pipsHtml}
      </div>

      <div class="ls-badges-row">
        <span class="ls-badge-pill ${hasRiftWitness ? 'earned' : ''}" style="--bc:#38bdf8" title="Расшифруй минимум 3 секрета Архива">
          <span>${hasRiftWitness ? '✦' : '◇'}</span>
          <span>Свидетель Разлома</span>
          <span class="ls-b-req">≥3</span>
        </span>
        <span class="ls-badge-pill ${hasTetrarchy ? 'earned' : ''}" style="--bc:#f4c542" title="Расшифруй секреты всех 4 Столпов: Sideros, Agasya, Abilier, Caster">
          <span>${hasTetrarchy ? '★' : '☆'}</span>
          <span>Знаток Тетрархии</span>
          <span class="ls-b-req">4 Столпа</span>
        </span>
        <span class="ls-badge-pill ${hasArchivist ? 'earned' : ''}" style="--bc:#a855f7" title="Расшифруй минимум 10 секретов Архива">
          <span>${hasArchivist ? '◈' : '◇'}</span>
          <span>Архивариус</span>
          <span class="ls-b-req">≥10</span>
        </span>
      </div>
    `;

    const d000Btn = bar.querySelector('#lsDossier000Btn');
    if (d000Btn) {
      d000Btn.addEventListener('click', () => {
        if (decryptedSet.size >= total) {
          playSfx('decrypt');
          openDossier000Modal();
        } else {
          const left = total - decryptedSet.size;
          notifyToast(`🔒 Досье 000 запечатано: осталось расшифровать ещё ${left} из ${total} секретов.`);
        }
      });
    }

    bar.querySelectorAll('[data-ls-jump]').forEach((pip) => {
      pip.addEventListener('click', () => {
        const t = pip.getAttribute('data-ls-jump');
        playSfx('click');
        jumpToKit(t);
      });
    });
  }

  function ensureDossier000Modal() {
    let modal = document.getElementById('lsDossier000Modal');
    if (modal) return modal;

    modal = document.createElement('div');
    modal.id = 'lsDossier000Modal';
    modal.className = 'ls-modal-backdrop';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-labelledby', 'lsDossier000Title');
    modal.innerHTML = `
      <div class="ls-modal-shell">
        <div class="ls-modal-head">
          <div>
            <div class="ls-modal-code">ФАЙЛ // 000-NULL &bull; ДОПУСК: ВНЕШНИЙ НАБЛЮДАТЕЛЬ</div>
            <h3 class="ls-modal-title" id="lsDossier000Title">Досье 000: Кто написал Интелкорию?</h3>
          </div>
          <button type="button" class="ls-modal-close" id="lsDossier000Close" aria-label="Закрыть Досье 000">&times;</button>
        </div>

        <div class="ls-modal-body">
          <p>Если вы открыли эту запись — значит, все семнадцать печатей Архива сломаны. Теперь можно сказать прямо: <strong>Раскол Миров никогда не был случайностью.</strong></p>

          <p>Интелкория — это замкнутый <strong>эксперимент сдерживания (Контур 000)</strong>, созданный для изоляции четырёх фундаментальных сил — <em>Физики (Sideros)</em>, <em>Оси Баланса (Agasya)</em>, <em>Закона (Abilier)</em> и <em>Памяти (Caster)</em> — внутри бесконечной дуэльной петли. Пока Столпы держат арену, а пришельцы и хищники испытывают их на прочность, четыре силы уравновешивают друг друга и не вырываются за пределы мира.</p>

          <div class="ls-modal-quote">
            [LOG // TICK 0x0000]: «Кодекс Абилиера — не закон, а файл конфигурации. Плиты ринга пересобираются каждые 20 тиков в секунду. Подопытные уверены, что сами выбрали бой.»
          </div>

          <div class="ls-modal-grid">
            <div class="ls-modal-note" style="--nc:#22d3ee">
              <h5>Подозреваемый #01 &bull; Glitch</h5>
              <p>Единственный, кто провалился между строками рендера и увидел сырой адрес памяти под плитами. Его <code>BSOD</code> — не магия, а принудительный сброс стека арены.</p>
            </div>
            <div class="ls-modal-note" style="--nc:#f4c542">
              <h5>Подозреваемый #02 &bull; Ruben</h5>
              <p>Как Само Время, он сразу заметил неестественный пульс — ровно <code>20 TPS</code> вместо живого потока вечности. Он вошёл в Разлом ради Сидероса, но уже знает, что за стеклом кто-то смотрит.</p>
            </div>
          </div>

          <div class="ls-modal-observer">
            <strong>ФИНАЛЬНАЯ ЗАПИСЬ РЕЕСТРА:</strong> Эксперимент не может идти в пустоте — симуляции нужен тот, кто читает её логи, сталкивает чемпионов и открывает тайные страницы. В протоколе Архива у этого существа нет имени, только статус: <strong>«ВНЕШНИЙ НАБЛЮДАТЕЛЬ»</strong>. Посмотри на экран. Интелкория существует ровно до тех пор, пока ты её читаешь.
          </div>
        </div>

        <div class="ls-modal-foot">
          <span class="ls-modal-stamp">STATUS: 17/17 DECRYPTED // OBSERVER VERIFIED</span>
          <button type="button" class="lore-qa-btn spark" id="lsDossier000CloseBtn">Закрыть протокол</button>
        </div>
      </div>
    `;

    document.body.appendChild(modal);

    const close = () => closeDossier000Modal();
    modal.querySelector('#lsDossier000Close').addEventListener('click', close);
    modal.querySelector('#lsDossier000CloseBtn').addEventListener('click', close);
    modal.addEventListener('click', (e) => {
      if (e.target === modal) close();
    });
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('open')) close();
    });

    return modal;
  }

  function openDossier000Modal() {
    const modal = ensureDossier000Modal();
    modal.classList.add('open');
    document.body.classList.add('modal-open');
  }

  function closeDossier000Modal() {
    const modal = document.getElementById('lsDossier000Modal');
    if (modal) modal.classList.remove('open');
    document.body.classList.remove('modal-open');
  }

  /* ========================================================================
     SYSTEM 2: 3-WAY DOMAIN CLASH (GOJO vs YUJI vs GLITCH + BSOD SHATTER)
     ======================================================================== */
  const DOMAIN_SCENARIOS = {
    gojo: {
      id: 'gojo',
      accent: '#60a5fa',
      kicker: 'СЦЕНАРИЙ I // РАСШИРЕНИЕ ТЕРРИТОРИИ: ГОДЖО',
      title: 'Необъятная Бездна — Бесконечное Давление Информации',
      text: 'Сфера Годжо заливает плиты Интелкории бесконечным потоком незавершённых восприятий. Внутри барьера чужая реакция застывает на доле тика, а строгие статьи Кодекса Абилиера начинают трещать: закон арены физически не рассчитан на обработку бесконечности в одном кадре.',
      quote: '«Не переживай, Абилиер. Твой Кодекс просто не тянет бесконечность — сейчас сам увидишь синюю полоску нагрузки.»',
      metrics: [
        { lbl: 'Поток информации', val: '∞ БИТ / ТИК' },
        { lbl: 'Статус Кодекса Абилиера', val: 'ТРЕЩИНА 78%' },
        { lbl: 'Контр-давление', val: 'Шесть Глаз // Активны' }
      ]
    },
    yuji: {
      id: 'yuji',
      accent: '#f43f5e',
      kicker: 'СЦЕНАРИЙ II // РАСШИРЕНИЕ ТЕРРИТОРИИ: ЮДЗИ',
      title: 'Храм Злобы — Чистая Воля и Разрезы Без Проклятой Крови',
      text: 'Юдзи отверг проклятую кровь Барона и ответил Бездне чистой, несломленной волей. Его Храм Злобы без единого барьера крошит камень арены шквалом невидимых разрезов — сталкиваясь лоб в лоб с Бездной Годжо, он превращает центр ринга в зону двойного коллапса.',
      quote: '«Никакой чужой крови и никаких сделок. Если твой барьер не треснет с первого удара — я ударю ещё сто раз.»',
      metrics: [
        { lbl: 'Плотность разрезов', val: '120 РАЗРЕЗОВ / СЕК' },
        { lbl: 'Печать Барона', val: 'ОТВЕРГНУТА (0%)' },
        { lbl: 'Статус Кодекса Абилиера', val: 'ПЕРЕГРУЗКА КОНТУРА' }
      ]
    },
    glitch: {
      id: 'glitch',
      accent: '#22d3ee',
      kicker: 'СЦЕНАРИЙ III // КРИТИЧЕСКИЙ ПЕРЕХВАТ: ГЛИТЧ',
      title: 'BSOD Перехват — Падение Обоих Доменов Одновременно',
      text: 'Пока Бездна Годжо и Храм Злобы Юдзи рвут границы Кодекса с противоположных сторон, Глитч вклинивает в зазор между их барьерами одну битую инструкцию (ERR_DOMAIN_OVERFLOW // 0x00). Оба домена пытаются обратиться к одному и тому же адресу памяти — и за 0.7 секунды схлопываются в синий экран сбоя!',
      quote: '«Два бога спорят, чей барьер круче? Классно. Я просто освободил указатель — перезагружайтесь.»',
      metrics: [
        { lbl: 'Код исключения', val: 'ERR_DOMAIN_OVERFLOW // 0x00' },
        { lbl: 'Затронуто доменов', val: '2 / 2 (КРАШ ОБОИХ)' },
        { lbl: 'Пропуск кадров', val: '0.70 СЕК // BSOD SHATTER' }
      ]
    }
  };

  function mountDomainClash() {
    const duelEl = document.getElementById('lore-duel');
    if (!duelEl || document.getElementById('lore-domain-clash')) return;

    const section = document.createElement('section');
    section.id = 'lore-domain-clash';
    section.className = 'ls-domain-clash';
    section.setAttribute('data-mode', 'gojo');
    section.style.scrollMarginTop = '24px';

    const kits = getKitsList();
    const fighterTags = ['gojo', 'yuji', 'glitch'];
    const fighterPills = fighterTags.map((tag) => {
      const k = kits.find((x) => x.tag === tag);
      if (!k) return '';
      return `<button type="button" class="ls-node-chip" style="--nc:${escHtml(k.color)}" data-dc-hero="${escHtml(k.tag)}">${k.img ? `<img src="${k.img}" alt="${escHtml(k.name)}">` : ''}<span>${escHtml(k.name)}</span></button>`;
    }).join('');

    section.innerHTML = `
      <div class="ls-dc-bg" aria-hidden="true"></div>
      <div class="ls-dc-scrim" aria-hidden="true"></div>
      <div class="ls-dc-grain" aria-hidden="true"></div>
      <div class="ls-dc-watermark" aria-hidden="true">DOMAIN CLASH</div>

      <div class="ls-dc-bsod" id="lsDcBsod" aria-hidden="true">
        <div class="ls-dc-bsod-code">ERR_DOMAIN_OVERFLOW // 0x00</div>
        <div class="ls-dc-bsod-sub">FATAL BARRIER COLLISION: INFINITE_VOID × MALEVOLENT_SHRINE — FORCE HALT BY GLITCH</div>
      </div>

      <div class="ls-dc-inner">
        <div class="ls-dc-head">
          <div>
            <div class="ls-dc-badges">
              <span class="ls-dc-badge-crimson">3-WAY</span>
              <span class="ls-dc-badge-meta">ГЛАВА VII &bull; ГОДЖО × ЮДЗИ × ГЛИТЧ</span>
            </div>
            <h3 class="ls-dc-title">Трёхсторонний Domain Clash</h3>
            <p class="ls-dc-sub">Единственный миг в истории Интелкории, когда два чужих Домена расшатали Кодекс Абилиера — а третья сторона просто уронила сервер.</p>
          </div>
        </div>

        <div class="ls-dc-tabs" role="tablist" aria-label="Сценарии Domain Clash">
          <button type="button" class="ls-dc-tab active" role="tab" aria-selected="true" data-dc-tab="gojo" style="--tc:#60a5fa">
            <span class="ls-dc-tab-tag">01 // БЕСКОНЕЧНОСТЬ</span>
            <span class="ls-dc-tab-name">Необъятная Бездна (Годжо)</span>
          </button>
          <button type="button" class="ls-dc-tab" role="tab" aria-selected="false" data-dc-tab="yuji" style="--tc:#f43f5e">
            <span class="ls-dc-tab-tag">02 // ЧИСТАЯ ВОЛЯ</span>
            <span class="ls-dc-tab-name">Храм Злобы (Юдзи)</span>
          </button>
          <button type="button" class="ls-dc-tab" role="tab" aria-selected="false" data-dc-tab="glitch" style="--tc:#22d3ee">
            <span class="ls-dc-tab-tag">03 // 0x00 OVERFLOW</span>
            <span class="ls-dc-tab-name">BSOD Перехват (Глитч)</span>
          </button>
        </div>

        <div class="ls-dc-stage" id="lsDcStage"></div>

        <div class="ls-dc-actions">
          <div class="ls-dc-fighters">${fighterPills}</div>
          <button type="button" class="lore-qa-btn spark" id="lsDcReplayBsod">⚡ Запустить BSOD Перехват</button>
        </div>
      </div>
    `;

    duelEl.insertAdjacentElement('afterend', section);

    const bsodEl = section.querySelector('#lsDcBsod');
    let bsodTimer = null;

    function triggerBsodOverlay() {
      playSfx('glitch');
      if (!bsodEl) return;
      bsodEl.classList.remove('active');
      void bsodEl.offsetWidth; // restart CSS animation cleanly
      bsodEl.classList.add('active');
      clearTimeout(bsodTimer);
      bsodTimer = setTimeout(() => bsodEl.classList.remove('active'), 740);
    }

    function setScenario(mode, opts) {
      const sc = DOMAIN_SCENARIOS[mode] || DOMAIN_SCENARIOS.gojo;
      section.setAttribute('data-mode', sc.id);
      section.style.setProperty('--dc-accent', sc.accent);

      section.querySelectorAll('[data-dc-tab]').forEach((tab) => {
        const active = tab.getAttribute('data-dc-tab') === sc.id;
        tab.classList.toggle('active', active);
        tab.setAttribute('aria-selected', active ? 'true' : 'false');
      });

      const stage = section.querySelector('#lsDcStage');
      if (stage) {
        stage.innerHTML = `
          <div>
            <div class="ls-dc-story-kicker">${escHtml(sc.kicker)}</div>
            <h4 class="ls-dc-story-title">${escHtml(sc.title)}</h4>
            <p class="ls-dc-story-text">${escHtml(sc.text)}</p>
            <div class="ls-dc-quote">${escHtml(sc.quote)}</div>
          </div>
          <div class="ls-dc-metrics">
            ${sc.metrics.map((m) => `
              <div class="ls-dc-metric">
                <span class="ls-dc-metric-lbl">${escHtml(m.lbl)}</span>
                <span class="ls-dc-metric-val">${escHtml(m.val)}</span>
              </div>
            `).join('')}
          </div>
        `;
      }

      if (sc.id === 'glitch' && !(opts && opts.silent)) {
        triggerBsodOverlay();
      } else if (!(opts && opts.silent)) {
        playSfx('click');
      }
    }

    section.querySelectorAll('[data-dc-tab]').forEach((btn) => {
      btn.addEventListener('click', () => {
        setScenario(btn.getAttribute('data-dc-tab'));
      });
    });

    const replayBtn = section.querySelector('#lsDcReplayBsod');
    if (replayBtn) {
      replayBtn.addEventListener('click', () => setScenario('glitch'));
    }

    section.querySelectorAll('[data-dc-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        playSfx('click');
        jumpToKit(btn.getAttribute('data-dc-hero'));
      });
    });

    setScenario('gojo', { silent: true });
  }

  /* ========================================================================
     SYSTEM 3: 3D GRAPH FACTION FILTER + BFS SHORTEST PATH (A -> B)
     ======================================================================== */
  // Canonical hero-to-hero edges aligned with RAW.edges + KITS[i].connections
  const CANON_HERO_EDGES = [
    ['sideros', 'agasya', 'Тетрархия'],
    ['agasya', 'abilier', 'Тетрархия'],
    ['abilier', 'caster', 'Тетрархия'],
    ['caster', 'sideros', 'Тетрархия'],
    ['sideros', 'abilier', 'Тетрархия'],
    ['agasya', 'caster', 'Тетрархия'],
    ['sideros', 'baryon', 'остаток цикла'],
    ['sideros', 'prion', 'гамма-сброс спор'],
    ['sideros', 'freezer', 'пакт охлаждения'],
    ['sideros', 'zipper', 'осколок ретранслятора'],
    ['sideros', 'gojo', 'спарринг-партнёр'],
    ['sideros', 'ruben', 'лучшие братаны'],
    ['agasya', 'baron', 'проклятие голода'],
    ['agasya', 'prion', 'заслон очищения'],
    ['agasya', 'bleach', 'научил стойке'],
    ['agasya', 'yuji', 'признал волю'],
    ['abilier', 'darker', 'цепи каземата'],
    ['abilier', 'avoidance', 'вычеркнул имя'],
    ['abilier', 'gambler', 'стёртая строка'],
    ['abilier', 'glitch', 'ересь Кодекса'],
    ['abilier', 'zipper', 'разрывы границ'],
    ['abilier', 'gojo', 'признал исключение'],
    ['abilier', 'ruben', 'отражает безмолвие'],
    ['caster', 'freezer', 'ледяные статуи'],
    ['caster', 'gojo', 'наставник'],
    ['caster', 'bleach', 'дар Банкая'],
    ['caster', 'avoidance', 'слепая руна'],
    ['caster', 'gambler', 'украденная гиря'],
    ['zipper', 'bleach', 'прорвал его небо'],
    ['zipper', 'glitch', 'шов + битая строка'],
    ['glitch', 'gambler', 'сбитые вероятности'],
    ['glitch', 'ruben', 'изучает сбои тиков'],
    ['glitch', 'bleach', 'подмена удара'],
    ['freezer', 'avoidance', 'украдена искра'],
    ['freezer', 'prion', 'ледяная стена'],
    ['freezer', 'baryon', 'сдерживает коллапс'],
    ['freezer', 'zipper', 'трение топит лёд'],
    ['avoidance', 'gambler', 'мёртвые зоны'],
    ['avoidance', 'ruben', 'мёртвые зоны'],
    ['gojo', 'yuji', 'учитель / сосуд'],
    ['gojo', 'baryon', 'схожая пустота'],
    ['darker', 'yuji', 'охота на сосуд'],
    ['darker', 'gojo', 'зависть к Бездне'],
    ['darker', 'baron', 'торг кровью'],
    ['baron', 'yuji', 'отказ от крови'],
    ['baron', 'gambler', 'кровавый долг'],
    ['baron', 'prion', 'угроза запасам'],
    ['gambler', 'darker', 'дым в обмен'],
    ['gambler', 'yuji', 'уважает кулаки'],
    ['bleach', 'avoidance', 'дуэль клинков'],
    ['bleach', 'yuji', 'уважение дуэлянта'],
    ['baryon', 'zipper', 'рвёт швы'],
    ['baryon', 'ruben', 'спор о времени']
  ];

  function buildHeroGraph() {
    const kits = getKitsList();
    const valid = new Set(kits.map((k) => k.tag));
    const adj = new Map();
    valid.forEach((t) => adj.set(t, new Map()));

    function addEdge(a, b, label) {
      if (!valid.has(a) || !valid.has(b) || a === b) return;
      if (!adj.get(a).has(b)) adj.get(a).set(b, label);
      if (!adj.get(b).has(a)) adj.get(b).set(a, label);
    }

    // Prefer concise canonical labels first
    CANON_HERO_EDGES.forEach(([a, b, lbl]) => addEdge(a, b, lbl));

    // Merge any additional links from KITS[i].connections
    kits.forEach((k) => {
      if (Array.isArray(k.connections)) {
        k.connections.forEach(([target, lbl]) => {
          addEdge(k.tag, target, lbl || 'связь');
        });
      }
    });

    return adj;
  }

  function findShortestHeroPath(adj, startTag, endTag) {
    if (!adj.has(startTag) || !adj.has(endTag)) return null;
    if (startTag === endTag) return [{ tag: startTag, via: null }];

    const queue = [startTag];
    const parent = new Map();
    parent.set(startTag, null);

    while (queue.length) {
      const curr = queue.shift();
      if (curr === endTag) break;
      const neighbors = adj.get(curr);
      if (!neighbors) continue;
      for (const [next, label] of neighbors.entries()) {
        if (!parent.has(next)) {
          parent.set(next, { prev: curr, label });
          queue.push(next);
        }
      }
    }

    if (!parent.has(endTag)) return null;

    const path = [];
    let cursor = endTag;
    while (cursor !== null) {
      const info = parent.get(cursor);
      path.push({ tag: cursor, via: info ? info.label : null });
      cursor = info ? info.prev : null;
    }
    path.reverse();
    return path;
  }

  function mountGraphControls() {
    const graphPane = document.getElementById('loreGraphPane');
    if (!graphPane || document.getElementById('lsGraphControlStrip')) return;

    const shell = graphPane.querySelector('.lg-shell') || graphPane;
    const strip = document.createElement('div');
    strip.id = 'lsGraphControlStrip';
    strip.className = 'ls-graph-strip';

    const kits = getKitsList();
    const sortedKits = kits.slice().sort((a, b) => a.name.localeCompare(b.name));
    const factions = getFactionsList();
    const adj = buildHeroGraph();

    const factionButtonsHtml = [
      { id: 'all', name: 'Все', color: '#38bdf8' },
      ...factions.map((f) => ({
        id: f.id,
        name: f.id === 'tetra' ? 'Тетрархия' : (f.id === 'apex' ? 'Хищники' : f.name),
        color: f.color
      }))
    ].map((f, idx) => `
      <button type="button" class="ls-fac-btn ${idx === 0 ? 'active' : ''}" data-ls-fac="${escHtml(f.id)}" style="--fc:${escHtml(f.color)}">
        <span class="ls-fac-dot"></span>
        <span>${escHtml(f.name)}</span>
      </button>
    `).join('');

    const optionsHtml = sortedKits.map((k) => `<option value="${escHtml(k.tag)}">${escHtml(k.name)}</option>`).join('');

    strip.innerHTML = `
      <div class="ls-gs-row">
        <div class="ls-gs-factions" role="group" aria-label="Фильтр по фракциям">
          <span class="ls-gs-label">Фракция:</span>
          ${factionButtonsHtml}
        </div>
        <div class="ls-bfs-controls" role="group" aria-label="Поиск кратчайшего пути между героями">
          <span class="ls-gs-label">Путь (A → B):</span>
          <select id="lsBfsFrom" class="ls-bfs-select" aria-label="От героя">${optionsHtml}</select>
          <button type="button" id="lsBfsSwap" class="ls-bfs-swap" title="Поменять местами">⇄</button>
          <select id="lsBfsTo" class="ls-bfs-select" aria-label="До героя">${optionsHtml}</select>
          <button type="button" id="lsBfsRun" class="ls-bfs-btn">Найти путь</button>
        </div>
      </div>
      <div class="ls-fac-summary" id="lsFacSummary"></div>
      <div class="ls-bfs-result" id="lsBfsResult"></div>
    `;

    shell.prepend(strip);

    const selA = strip.querySelector('#lsBfsFrom');
    const selB = strip.querySelector('#lsBfsTo');
    if (selA && kits.some((k) => k.tag === 'sideros')) selA.value = 'sideros';
    if (selB && kits.some((k) => k.tag === 'glitch')) selB.value = 'glitch';

    let activeFac = 'all';

    function renderFactionSummary(facId) {
      activeFac = facId;
      strip.querySelectorAll('[data-ls-fac]').forEach((b) => {
        b.classList.toggle('active', b.getAttribute('data-ls-fac') === facId);
      });

      const summary = strip.querySelector('#lsFacSummary');
      if (!summary) return;

      const facObj = factions.find((f) => f.id === facId);
      const memberSet = facObj ? new Set(facObj.members) : new Set(kits.map((k) => k.tag));
      const accent = facObj ? facObj.color : '#38bdf8';
      summary.style.setProperty('--fc', accent);

      // Count internal & cross-faction connections
      let internalEdges = 0;
      let externalEdges = 0;
      const seenPairs = new Set();
      memberSet.forEach((tag) => {
        const nbrs = adj.get(tag);
        if (!nbrs) return;
        nbrs.forEach((_, nb) => {
          const pairKey = [tag, nb].sort().join('|');
          if (seenPairs.has(pairKey)) return;
          seenPairs.add(pairKey);
          if (memberSet.has(nb)) internalEdges += 1;
          else externalEdges += 1;
        });
      });

      const nodesHtml = sortedKits.map((k) => {
        const inFac = memberSet.has(k.tag);
        if (facId !== 'all' && !inFac) {
          return `<button type="button" class="ls-node-chip dimmed" style="--nc:${escHtml(k.color)}" data-ls-focus="${escHtml(k.tag)}" title="Не в этой фракции — клик всё равно наведёт камеру">${k.img ? `<img src="${k.img}" alt="">` : ''}<span>${escHtml(k.name)}</span></button>`;
        }
        return `<button type="button" class="ls-node-chip" style="--nc:${escHtml(k.color)}" data-ls-focus="${escHtml(k.tag)}" title="Сфокусировать 3D-граф на ${escHtml(k.name)}">${k.img ? `<img src="${k.img}" alt="">` : ''}<span>${escHtml(k.name)}</span></button>`;
      }).join('');

      const titleText = facObj
        ? `<strong>${escHtml(facObj.name)}</strong> — ${escHtml(facObj.motto)}`
        : '<strong>Все 4 фракции Интелкории</strong> — клик по любому герою наведёт 3D-камеру';

      const statsText = facObj
        ? `Узлов: ${memberSet.size} • Внутри: ${internalEdges} • Внешних связей: ${externalEdges}`
        : `Героев: ${kits.length} • Канонических связей: ${internalEdges}`;

      summary.innerHTML = `
        <div class="ls-fac-summary-head">
          <span>${titleText}</span>
          <span class="ls-fac-summary-stats">${escHtml(statsText)}</span>
        </div>
        <div class="ls-fac-nodes">${nodesHtml}</div>
      `;

      summary.querySelectorAll('[data-ls-focus]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = btn.getAttribute('data-ls-focus');
          playSfx('click');
          if (window.LoreGraph3D && typeof window.LoreGraph3D.focus === 'function') {
            window.LoreGraph3D.focus(t);
          }
        });
      });
    }

    function runBfsRender(silent) {
      const resBox = strip.querySelector('#lsBfsResult');
      if (!resBox || !selA || !selB) return;

      const a = selA.value;
      const b = selB.value;
      const path = findShortestHeroPath(adj, a, b);

      if (!silent) playSfx('click');

      if (!path) {
        resBox.innerHTML = '<div class="ls-bfs-meta">Путь между выбранными героями не найден.</div>';
        return;
      }

      const steps = path.length - 1;
      const chainHtml = path.map((step, idx) => {
        const k = kits.find((x) => x.tag === step.tag);
        const name = k ? k.name : step.tag;
        const color = k ? k.color : '#38bdf8';
        const img = k && k.img ? `<img src="${k.img}" alt="${escHtml(name)}">` : '';
        const edgeHtml = idx > 0
          ? `<span class="ls-bfs-edge">→ [${escHtml(step.via || 'связь')}] →</span>`
          : '';
        return `${edgeHtml}<button type="button" class="ls-node-chip" style="--nc:${escHtml(color)}" data-ls-bfs-focus="${escHtml(step.tag)}" title="Показать ${escHtml(name)} в 3D-графе">${img}<span>${escHtml(name)}</span></button>`;
      }).join('');

      resBox.innerHTML = `
        <div class="ls-bfs-meta">
          <span>Кратчайший канонический путь (BFS): <strong>${steps === 0 ? 'один и тот же герой' : `${steps} ${steps === 1 ? 'переход' : (steps < 5 ? 'перехода' : 'переходов')}`}</strong></span>
          <span>Клик по узлу фокусирует 3D-граф</span>
        </div>
        <div class="ls-bfs-chain">${chainHtml}</div>
      `;

      resBox.querySelectorAll('[data-ls-bfs-focus]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const t = btn.getAttribute('data-ls-bfs-focus');
          playSfx('click');
          if (window.LoreGraph3D && typeof window.LoreGraph3D.focus === 'function') {
            window.LoreGraph3D.focus(t);
          }
        });
      });

      if (!silent && window.LoreGraph3D && typeof window.LoreGraph3D.focus === 'function') {
        window.LoreGraph3D.focus(a);
      }
    }

    strip.querySelectorAll('[data-ls-fac]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-ls-fac');
        playSfx('click');
        renderFactionSummary(id);
        if (id !== 'all') {
          const facObj = factions.find((f) => f.id === id);
          if (facObj && facObj.members && facObj.members[0] && window.LoreGraph3D && typeof window.LoreGraph3D.focus === 'function') {
            window.LoreGraph3D.focus(facObj.members[0]);
          }
        }
      });
    });

    const swapBtn = strip.querySelector('#lsBfsSwap');
    if (swapBtn && selA && selB) {
      swapBtn.addEventListener('click', () => {
        const tmp = selA.value;
        selA.value = selB.value;
        selB.value = tmp;
        runBfsRender(false);
      });
    }

    const runBtn = strip.querySelector('#lsBfsRun');
    if (runBtn) runBtn.addEventListener('click', () => runBfsRender(false));
    if (selA) selA.addEventListener('change', () => runBfsRender(false));
    if (selB) selB.addEventListener('change', () => runBfsRender(false));

    renderFactionSummary('all');
    runBfsRender(true);
  }

  /* ========================================================================
     SYSTEM 4: EDITORIAL SHOWCASE OF 7 ALCHEMY v4.0 ARTIFACTS
     ======================================================================== */
  const ALCHEMY_ARTIFACTS = [
    {
      index: 'A-01',
      id: 'philosopher_stone',
      name: 'Философский Камень',
      tier: 'Мифический // v4.0',
      color: '#ef4444',
      lore: '«Красный венец Пяти Горнил Кастера: капля звёздной окалины Сидероса, сплавленная со светом Агасьи в сердце Котла Арканы.»',
      mech: 'Высший катализатор трансмутации в алтаре Lv.3: открывает предельную варку без срыва формулы, усиливает выход редких эликсиров и служит ключом к тайным рецептам Убежища.'
    },
    {
      index: 'A-02',
      id: 'chronos_hourglass',
      name: 'Песочные Часы Хроноса',
      tier: 'Реликвия // Время',
      color: '#f4c542',
      lore: '«Внутри колбы течёт не песок, а пыль с циферблата Рубена — каждый переворот крадёт секунды прямо из такта арены.»',
      mech: 'Управляет темпом алхимических циклов: ускоряет созревание отваров в котле и стабилизирует длительность боевых эликсиров при смене фаз дуэли.'
    },
    {
      index: 'A-03',
      id: 'mirror_ampoule',
      name: 'Зеркальная Ампула',
      tier: 'Реликвия // Отражение',
      color: '#38bdf8',
      lore: '«Выдута из хрустальной пыли маски Абилиера и ртутного стекла; помнит вкус последнего зелья, коснувшегося её стенок.»',
      mech: 'Позволяет дублировать дозу выверенной формулы или отражать наложенный алхимический дебафф, экономя редкие реагенты в затяжном бою.'
    },
    {
      index: 'A-04',
      id: 'sculk_tuning_fork',
      name: 'Скалковый Камертон',
      tier: 'Резонатор // Скалк',
      color: '#22d3ee',
      lore: '«Отлит из глубинного эха нижних сводов, где споры Приона прислушиваются к каждому шагу на плитах ринга.»',
      mech: 'Синхронизирует алтарь на ступени жара Скалк: усиливает вибрационный резонанс котла, расширяя эффективный радиус алхимических бомб и облаков.'
    },
    {
      index: 'A-05',
      id: 'stasis_seal',
      name: 'Печать Стазиса',
      tier: 'Печать // Контроль',
      color: '#818cf8',
      lore: '«Восковой оттиск вычеркнутой статьи Кодекса: запечатывает не заклинания, а сам распад вещества в крови.»',
      mech: 'Замораживает накопление токсичности и удерживает активный алхимический эффект на паузе, позволяя пережить пик передозировки без потери баффа.'
    },
    {
      index: 'A-06',
      id: 'eternal_wick',
      name: 'Вечный Фитиль',
      tier: 'Горнило // Огонь',
      color: '#f97316',
      lore: '«Сплетён из ферро-нити и искры первого горнила — горит ровно даже под ледяным дыханием Фризера.»',
      mech: 'Поддерживает стабильную ступень жара под котлом без расхода топлива и страхует капризные гибридные формулы от выкипания.'
    },
    {
      index: 'A-07',
      id: 'philosopher_dust',
      name: 'Философская Пыль',
      tier: 'Реагент // Красное Делание',
      color: '#fbbf24',
      lore: '«Тонкая фракция, оседающая на стенках реторты после Великого Делания; щепотка меняет природу любого настоя.»',
      mech: 'Расходный катализатор высшей пробы: повышает потенцию зелий, снижает штраф токсичности на единицу дозы и требуется для крафта верховных синергий.'
    }
  ];

  function mountAlchemyArtifacts() {
    const viewAlc = document.getElementById('view-alchemy');
    if (!viewAlc || document.getElementById('lsAlchemyArtifacts')) return;

    let currentTheme = 'obsidian';
    try {
      const saved = localStorage.getItem(STORAGE_ZINE_THEME_KEY);
      if (saved === 'paper' || saved === 'obsidian') currentTheme = saved;
    } catch (_) {}

    const wrap = document.createElement('section');
    wrap.id = 'lsAlchemyArtifacts';
    wrap.className = `ls-art-zine ${currentTheme === 'paper' ? 'theme-paper' : ''}`;
    wrap.setAttribute('aria-label', '7 Артефактов Алхимии v4.0');

    const cardsHtml = ALCHEMY_ARTIFACTS.map((art) => `
      <article class="ls-az-card" style="--ac:${escHtml(art.color)}">
        <div class="ls-az-card-top">
          <span class="ls-az-idx">${escHtml(art.index)}</span>
          <span class="ls-az-id">alchemy:${escHtml(art.id)}</span>
        </div>
        <div class="ls-az-name-row">
          <h4 class="ls-az-name">${escHtml(art.name)}</h4>
          <span class="ls-az-tier">${escHtml(art.tier)}</span>
        </div>
        <p class="ls-az-lore">${escHtml(art.lore)}</p>
        <div class="ls-az-mech">
          <strong>Игровая механика</strong>
          ${escHtml(art.mech)}
        </div>
      </article>
    `).join('');

    wrap.innerHTML = `
      <div class="ls-az-head">
        <div>
          <div class="ls-az-kicker">ОРДЕН КОТЛА // РЕЕСТР РЕЛИКВИЙ v4.0 &bull; A-01 — A-07</div>
          <h3 class="ls-az-title">Семь Артефактов Алхимии Интелкории</h3>
          <p class="ls-az-sub">Реальные артефакты Ведьмачьей Алхимии v4.0 — катализаторы, резонаторы и печати, определяющие мету Пяти Горнил.</p>
        </div>
        <div class="ls-az-theme-switch" role="group" aria-label="Стиль витрины артефактов">
          <button type="button" class="ls-az-tbtn ${currentTheme === 'obsidian' ? 'active' : ''}" data-az-theme="obsidian">Obsidian</button>
          <button type="button" class="ls-az-tbtn ${currentTheme === 'paper' ? 'active' : ''}" data-az-theme="paper">Paper Zine</button>
        </div>
      </div>
      <div class="ls-az-grid">
        ${cardsHtml}
      </div>
    `;

    viewAlc.appendChild(wrap);

    wrap.querySelectorAll('[data-az-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-az-theme') === 'paper' ? 'paper' : 'obsidian';
        wrap.classList.toggle('theme-paper', next === 'paper');
        wrap.querySelectorAll('[data-az-theme]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-az-theme') === next);
        });
        playSfx('click');
      });
    });
  }

  /* ========================================================================
     BOOT & PUBLIC API
     ======================================================================== */
  function boot() {
    decryptedSet = loadDecryptedSet();
    wrapSecretTriggers();
    renderArchiveBar();
    mountDomainClash();
    mountGraphControls();
    mountAlchemyArtifacts();

    window.IntelcoriaLoreSystems = {
      recordDecrypt(tag) { return recordDecrypted(tag); },
      openDossier000() { openDossier000Modal(); },
      closeDossier000() { closeDossier000Modal(); },
      getProgress() {
        const total = getValidTags().length || 17;
        return {
          count: decryptedSet.size,
          total,
          unlocked: decryptedSet.size >= total,
          tags: Array.from(decryptedSet)
        };
      },
      resetProgress() {
        decryptedSet = new Set();
        saveDecryptedSet(decryptedSet);
        renderArchiveBar();
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();

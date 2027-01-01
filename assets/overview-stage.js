/* ==========================================================================
   INTELCORIA WIKI — FLAGSHIP HOME PAGE STAGE (#ovStageRoot)
   Builds kinetic marquee, live 17-champion artwork gallery, asymmetric bento
   showcase, 4-faction poster wall, click-to-copy quick-start terminal, and
   animated KPI strip right beneath #edHeroStage inside #view-overview.
   ========================================================================== */
(function () {
  'use strict';

  const MARQUEE_PHRASES = [
    'INTELCORIA // 26.3',
    '17 ЧЕМПИОНОВ',
    '192 ФОРМУЛЫ АЛХИМИИ',
    'МЕДИАНА 231.2 PBS',
    '0 CRITICAL ALERTS',
    '6 SHORTS 9:16',
    '81 .OGG SFX & 3D VFX',
    'ТРЕЙЛЕР 18S HYPERFRAMES',
    '4 ФРАКЦИИ РАЗЛОМА'
  ];

  const COMMAND_ROWS = [
    { cmd: '/trigger s1 .. s4', desc: 'Базовые боевые способности (уровни 1–5)' },
    { cmd: '/trigger s5', desc: 'Активный Ультимейт (КД 2 мин; s4 у 4-слотовых)' },
    { cmd: '/trigger awake', desc: 'Пробуждение / s6 (КД 7 мин; Прион авто — 30 мин)' },
    { cmd: '/trigger help', desc: 'Интерактивная справка в чате по текущему классу' }
  ];

  const PVP_CAPS = [
    { label: 'Бёрст-потолок урона', value: '≤ 50% HP', pct: 50 },
    { label: 'Стан (Stun)', value: '≤ 3.0 сек (60t)', pct: 43 },
    { label: 'Безмолвие (Silence)', value: '≤ 4.0 сек (глоб. 7с)', pct: 57 },
    { label: 'Анти-хил (Anti-Heal)', value: '≤ 6.0 сек (120t)', pct: 68 },
    { label: 'Контроль-аптайм', value: '< 35% времени боя', pct: 35 },
    { label: 'Медиана баланса PBS', value: '231.2 (0 critical)', pct: 84 }
  ];

  const PROG_STEPS = [
    { lvl: 'Ур. 0', name: 'Старт: s1 + s2', cost: '0 очков' },
    { lvl: 'Ур. 1', name: 'Слот s3', cost: '1 очко' },
    { lvl: 'Ур. 2', name: 'Слот s4', cost: '1 очко' },
    { lvl: 'Ур. 3', name: 'Апгрейд / Токамак', cost: '1 очко' },
    { lvl: 'Ур. 4', name: 'Ультимейт', cost: '2 очка' },
    { lvl: 'Ур. 5', name: 'Пробуждение', cost: '2 очка', peak: true }
  ];

  const FALLBACK_FACTIONS = [
    { id: 'tetra', name: 'Тетрархия и Пакт', tag: 'Опора мира', color: '#818cf8', motto: '«Мы не правим ареной — мы не даём ей рассыпаться в пепел.»', members: ['sideros', 'agasya', 'abilier', 'caster', 'freezer', 'ruben'] },
    { id: 'outlaws', name: 'Вне Правил', tag: 'Сломали систему', color: '#22d3ee', motto: '«Если закон написан не для нас — мы напишем свой.»', members: ['glitch', 'avoidance', 'zipper', 'gambler'] },
    { id: 'apex', name: 'Хищники • Своя Лига', tag: 'Плевать на короны', color: '#e11d48', motto: '«Боги придумали цепи и плазму. Мы просто забрали это себе.»', members: ['baryon', 'prion', 'darker', 'baron'] },
    { id: 'limitbreak', name: 'Пробившие Потолок', tag: 'Дикий фактор', color: '#fb7185', motto: '«Вставай на плиты и покажи предел.»', members: ['gojo', 'yuji', 'bleach'] }
  ];

  const SHORT_FACTION_LABELS = {
    tetra: 'Тетрархия',
    outlaws: 'Вне Правил',
    apex: 'Хищники',
    limitbreak: 'Потолок'
  };

  const ROLE_RU = {
    bruiser: 'Брузер',
    control: 'Контроль',
    assassin: 'Ассасин',
    mage: 'Маг',
    burst: 'Бёрст-дуэлянт',
    support: 'Саппорт',
    tank: 'Танк',
    specialist: 'Специалист',
    mobility: 'Мобильность',
    skirmisher: 'Скирмишер',
    hybrid: 'Гибрид'
  };

  function formatRole(role) {
    if (!role) return 'Чемпион Интелкории';
    const raw = String(role).trim();
    const mapped = ROLE_RU[raw.toLowerCase()];
    return mapped || raw;
  }

  function esc(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function playSfx(name) {
    if (window.IntelcoriaSFX && typeof window.IntelcoriaSFX.play === 'function') {
      try { window.IntelcoriaSFX.play(name || 'click'); } catch (_) {}
    }
  }

  function getKits() {
    return typeof KITS !== 'undefined' && Array.isArray(KITS) ? KITS : [];
  }

  function getFactions() {
    return typeof LORE_FACTIONS !== 'undefined' && Array.isArray(LORE_FACTIONS) && LORE_FACTIONS.length
      ? LORE_FACTIONS
      : FALLBACK_FACTIONS;
  }

  function getDossier(tag) {
    return (typeof LORE_DOSSIER !== 'undefined' && LORE_DOSSIER && LORE_DOSSIER[tag]) || {};
  }

  function getHeroFaction(tag) {
    const facs = getFactions();
    return facs.find((f) => Array.isArray(f.members) && f.members.includes(tag)) || facs[0];
  }

  function getDecryptedCount() {
    try {
      const raw = localStorage.getItem('intelcoria_decrypted_v1');
      if (!raw) return 0;
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return Math.min(17, parsed.length);
      if (parsed && typeof parsed === 'object') {
        return Math.min(17, Object.values(parsed).filter(Boolean).length);
      }
      return 0;
    } catch (_) {
      return 0;
    }
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function buildMarqueeHtml() {
    const items = MARQUEE_PHRASES.map(
      (p) => `<span class="ov-mq-item"><span class="ov-mq-dot"></span>${esc(p)}</span>`
    ).join('');
    return `
      <div class="ov-marquee" aria-hidden="true">
        <div class="ov-marquee-track">
          <div class="ov-marquee-group">${items}</div>
          <div class="ov-marquee-group">${items}</div>
        </div>
      </div>
    `;
  }

  function buildSpotlightInner(k, idx, total) {
    const d = getDossier(k.tag);
    const f = getHeroFaction(k.tag);
    const pbs = Number.isFinite(Number(k.total)) ? Number(k.total).toFixed(1) : '231.2';
    const slots = k.slots != null ? String(k.slots) : '5';
    const tier = k.tier ? String(k.tier) : 'A';
    const codex = d.codex || `${f.tag || 'CODEX'} // ${String(k.tag).toUpperCase()}`;
    const quote = d.quote || d.vsTag || k.note || 'Чемпион боевого ринга Интелкории.';
    const kc = k.color || '#e11d48';

    return `
      <img class="ov-spot-scene" src="assets/editorial/${esc(k.tag)}_scene.jpg" alt="${esc(k.name)} — сцена домена" style="--kc:${esc(kc)}">
      <div class="ov-spot-scrim"></div>
      <div class="ov-spot-top">
        <div class="ov-spot-badges">
          <span class="ov-spot-index">${pad2(idx + 1)} / ${pad2(total)}</span>
          <span class="ov-spot-faction" style="--kc:${esc(kc)}">${esc(f.name)}</span>
        </div>
        <div class="ov-spot-ink-wrap">
          <img class="ov-spot-ink" src="assets/editorial/${esc(k.tag)}_ink.jpg" alt="${esc(k.name)} — чернильный портрет">
        </div>
      </div>
      <div class="ov-spot-body" style="--kc:${esc(kc)}">
        <div class="ov-spot-codex">${esc(codex)}</div>
        <h3 class="ov-spot-name">${esc(k.name)}</h3>
        <div class="ov-spot-role">${esc(formatRole(k.role))}</div>
        <blockquote class="ov-spot-quote">${esc(quote)}</blockquote>
        <div class="ov-spot-metrics">
          <span class="ov-spot-pill">PBS <strong>${esc(pbs)}</strong></span>
          <span class="ov-spot-pill">Тир <strong>${esc(tier)}</strong></span>
          <span class="ov-spot-pill">Слотов <strong>${esc(slots)}</strong></span>
        </div>
        <div class="ov-spot-actions">
          <button type="button" class="ov-btn-crimson" data-ov-open-kit="${esc(k.tag)}">Открыть досье →</button>
          <button type="button" class="ov-btn-ghost" data-ov-open-reel="${esc(k.tag)}">▶ Reel 10s</button>
        </div>
      </div>
    `;
  }

  function buildMarkup() {
    const kits = getKits();
    const facs = getFactions();
    const defaultKit = kits.find((k) => k.tag === 'sideros') || kits[0];
    const defaultIdx = Math.max(0, kits.indexOf(defaultKit));
    const decrypted = getDecryptedCount();
    const decPct = Math.round((decrypted / 17) * 100);

    const filterBtns = [
      `<button type="button" class="ov-filter-btn active" data-ov-fac="all">Все ${kits.length || 17}</button>`,
      ...facs.map(
        (f) => `<button type="button" class="ov-filter-btn" data-ov-fac="${esc(f.id)}">${esc(SHORT_FACTION_LABELS[f.id] || f.name)}</button>`
      )
    ].join('');

    const tilesHtml = kits
      .map((k, i) => {
        const f = getHeroFaction(k.tag);
        const pbs = Number.isFinite(Number(k.total)) ? Number(k.total).toFixed(1) : '—';
        const isAct = defaultKit && k.tag === defaultKit.tag;
        return `
          <button type="button" class="ov-tile ${isAct ? 'active' : ''}" data-ov-tile="${esc(k.tag)}" data-ov-tile-fac="${esc(f.id)}" data-ov-tile-idx="${i}" style="--kc:${esc(k.color || '#e11d48')}">
            <div class="ov-tile-img-wrap">
              <img class="ov-tile-img" src="assets/editorial/${esc(k.tag)}_ink.jpg" alt="${esc(k.name)}" loading="lazy">
            </div>
            <div class="ov-tile-meta">
              <span class="ov-tile-name">${esc(k.name)}</span>
              <span class="ov-tile-pbs">${esc(pbs)}</span>
            </div>
          </button>
        `;
      })
      .join('') + `
        <button type="button" class="ov-tile ov-tile-cta" data-ov-go="quiz" data-ov-tile-fac="all" style="--kc:#e11d48">
          <div class="ov-tile-img-wrap">
            <img class="ov-tile-img" src="assets/editorial/intelcoria_seal_ink.jpg" alt="Подбор Чемпиона" loading="lazy">
          </div>
          <div class="ov-tile-meta">
            <span class="ov-tile-name">Подбор</span>
            <span class="ov-tile-pbs">Тест →</span>
          </div>
        </button>
      `;

    const factionsHtml = facs
      .map((f) => {
        const memberButtons = (f.members || [])
          .map((tag) => {
            const hero = kits.find((x) => x.tag === tag);
            const label = hero ? hero.name : tag;
            return `<button type="button" class="ov-fmember" data-ov-open-kit="${esc(tag)}">${esc(label)}</button>`;
          })
          .join('');
        return `
          <article class="ov-fcard" style="--fc:${esc(f.color || '#e11d48')}">
            <div class="ov-fcard-art">
              <img src="assets/lore/faction_${esc(f.id)}.jpg" alt="${esc(f.name)}" loading="lazy">
            </div>
            <div class="ov-fcard-body">
              <span class="ov-fcard-tag">${esc(f.tag || 'Фракция')}</span>
              <h4 class="ov-fcard-name">${esc(f.name)}</h4>
              <p class="ov-fcard-motto">${esc(f.motto || '')}</p>
              <div class="ov-fcard-members">${memberButtons}</div>
              <button type="button" class="ov-fcard-link" data-ov-go="lore">
                <span>Читать в Книге Лора</span><span>→</span>
              </button>
            </div>
          </article>
        `;
      })
      .join('');

    const cmdRowsHtml = COMMAND_ROWS.map(
      (r) => `
        <div class="ov-cmd-row">
          <div class="ov-cmd-info">
            <code class="ov-cmd-code">${esc(r.cmd)}</code>
            <span class="ov-cmd-desc">${esc(r.desc)}</span>
          </div>
          <button type="button" class="ov-copy-btn" data-ov-copy="${esc(r.cmd)}">Копировать</button>
        </div>
      `
    ).join('');

    const capsHtml = PVP_CAPS.map(
      (c) => `
        <div class="ov-cap-item">
          <div class="ov-cap-top">
            <span class="ov-cap-lbl">${esc(c.label)}</span>
            <span class="ov-cap-val">${esc(c.value)}</span>
          </div>
          <div class="ov-cap-track"><div class="ov-cap-fill" style="width:${c.pct}%"></div></div>
        </div>
      `
    ).join('');

    const progHtml = PROG_STEPS.map(
      (s) => `
        <div class="ov-prog-step ${s.peak ? 'is-peak' : ''}">
          <span class="ov-prog-lvl">${esc(s.lvl)}</span>
          <span class="ov-prog-name">${esc(s.name)}</span>
          <span class="ov-prog-cost">${esc(s.cost)}</span>
        </div>
      `
    ).join('');

    return `
      ${buildMarqueeHtml()}

      <!-- 2. LIVE 17-CHAMPION INTERACTIVE GALLERY -->
      <section class="ov-roster-stage" aria-label="Галерея 17 чемпионов">
        <div class="ov-sec-head">
          <div>
            <div class="ov-sec-kicker">LIVE ROSTER // 17 ЧЕМПИОНОВ</div>
            <h2 class="ov-sec-title">Атлас бойцов Интелкории</h2>
            <p class="ov-sec-sub">Наведи или нажми на портрет, чтобы увидеть сцену домена, цитату и телеметрию PBS.</p>
          </div>
          <div class="ov-filter-bar" role="tablist" aria-label="Фильтр по фракциям">
            ${filterBtns}
          </div>
        </div>
        <div class="ov-roster-split">
          <div class="ov-spotlight" id="ovSpotlight">
            ${defaultKit ? buildSpotlightInner(defaultKit, defaultIdx, kits.length || 17) : ''}
          </div>
          <div class="ov-roster-grid" id="ovRosterGrid">
            ${tilesHtml}
          </div>
        </div>
      </section>

      <!-- 3. ASYMMETRIC 12-COL EDITORIAL BENTO SHOWCASE -->
      <section class="ov-bento-section" aria-label="Ключевые разделы энциклопедии">
        <div class="ov-sec-head">
          <div>
            <div class="ov-sec-kicker">EXPLORE // МОДУЛИ ВИКИ</div>
            <h2 class="ov-sec-title">Все системы в одном пространстве</h2>
          </div>
        </div>
        <div class="ov-bento">
          <article class="ov-bcard span-7" data-ov-go="lore" role="button" tabindex="0">
            <img class="ov-bcard-bg" src="assets/lore/sideros_ruben_rift.jpg" alt="Книга Лора и Карта Разлома" loading="lazy">
            <div class="ov-bcard-scrim"></div>
            <div class="ov-bcard-body">
              <span class="ov-bcard-kicker">АРХИВ // ДОСЬЕ И РАЗЛОМ</span>
              <h3 class="ov-bcard-title">Книга Лора, VS-Арена и 3D-Граф</h3>
              <p class="ov-bcard-desc">7 иллюстрированных глав, 5-ярусный разрез цитадели, столкновение доменов и секретное Досье 000.</p>
              <div class="ov-bcard-progress"><div class="ov-bcard-progress-fill" id="ovArchiveFill" style="width:${decPct}%"></div></div>
              <div class="ov-bcard-foot">
                <span class="ov-bcard-meta" id="ovArchiveCount">${decrypted} / 17 расшифровано</span>
                <span class="ov-bcard-link">Открыть архив →</span>
              </div>
            </div>
          </article>

          <article class="ov-bcard span-5" data-ov-theater="trailer" role="button" tabindex="0">
            <img class="ov-bcard-bg" src="assets/lore/chap_7_domain_clash.jpg" alt="Кинотеатр HyperFrames" loading="lazy">
            <div class="ov-bcard-scrim"></div>
            <div class="ov-bcard-body">
              <span class="ov-bcard-kicker"><span class="ov-pulse-dot"></span>HYPERFRAMES // КИНОТЕАТР</span>
              <h3 class="ov-bcard-title">Трейлер, Shorts и 17 личных рилов</h3>
              <p class="ov-bcard-desc">18с 16:9 тизер Интелкории, 6 вертикальных 9:16 роликов и персональные шоурилы со звуком.</p>
              <div class="ov-bcard-btns">
                <button type="button" class="ov-btn-crimson" data-ov-theater="trailer">▶ 16:9 Трейлер</button>
                <button type="button" class="ov-btn-ghost" data-ov-theater="shorts">9:16 Shorts</button>
              </div>
            </div>
          </article>

          <article class="ov-bcard span-4" data-ov-go="combat" role="button" tabindex="0">
            <img class="ov-bcard-bg" src="assets/lore/chap_2_tokamak.jpg" alt="Бой, Броня и Медиана" loading="lazy">
            <div class="ov-bcard-scrim"></div>
            <div class="ov-bcard-body">
              <span class="ov-bcard-kicker">ТЕЛЕМЕТРИЯ // БАЛАНС</span>
              <h3 class="ov-bcard-title">Бой, Броня и Медиана 231.2</h3>
              <svg class="ov-mini-svg" viewBox="0 0 260 22" aria-hidden="true">
                <line x1="8" y1="12" x2="252" y2="12" stroke="rgba(255,255,255,0.22)" stroke-width="2"/>
                <rect x="92" y="8" width="76" height="8" rx="4" fill="rgba(225,29,72,0.28)" stroke="#e11d48" stroke-width="1"/>
                <line x1="130" y1="2" x2="130" y2="20" stroke="#f5f2eb" stroke-width="1.5"/>
                <circle cx="54" cy="12" r="3" fill="#9ba4b5"/>
                <circle cx="88" cy="12" r="3" fill="#cbd5e1"/>
                <circle cx="116" cy="12" r="3" fill="#f43f5e"/>
                <circle cx="148" cy="12" r="3" fill="#f5f2eb"/>
                <circle cx="182" cy="12" r="3" fill="#cbd5e1"/>
                <circle cx="216" cy="12" r="3" fill="#9ba4b5"/>
              </svg>
              <div class="ov-bcard-foot">
                <span class="ov-bcard-meta">0 / 17 CRITICAL</span>
                <span class="ov-bcard-link">Аналитика →</span>
              </div>
            </div>
          </article>

          <article class="ov-bcard span-4" data-ov-go="alchemy" role="button" tabindex="0">
            <img class="ov-bcard-bg" src="assets/lore/chap_6_prion.jpg" alt="Гримуар Алхимии" loading="lazy">
            <div class="ov-bcard-scrim"></div>
            <div class="ov-bcard-body">
              <span class="ov-bcard-kicker">ОРДЕН КОТЛА // ГРИМУАР</span>
              <h3 class="ov-bcard-title">Алхимия и Зелья • 192</h3>
              <p class="ov-bcard-desc">152 открытые формулы, 40 тайн, синергии и нижний симулятор котла.</p>
              <div class="ov-bcard-foot">
                <span class="ov-bcard-meta">17 источников</span>
                <span class="ov-bcard-link">Открыть свод →</span>
              </div>
            </div>
          </article>

          <article class="ov-bcard span-4" data-ov-go="quiz" role="button" tabindex="0">
            <img class="ov-bcard-bg" src="assets/lore/vs_arena_bg.jpg" alt="Подбор Чемпиона" loading="lazy">
            <div class="ov-bcard-scrim"></div>
            <div class="ov-bcard-body">
              <span class="ov-bcard-kicker">МАТЧМЕЙКИНГ // 10 ВОПРОСОВ</span>
              <h3 class="ov-bcard-title">Подбор Чемпиона</h3>
              <p class="ov-bcard-desc">Короткий тест стиля PvP/RPG с расчётом Топ-3 идеальных бойцов.</p>
              <div class="ov-bcard-foot">
                <span class="ov-bcard-meta">~1 минута</span>
                <span class="ov-bcard-link">Пройти тест →</span>
              </div>
            </div>
          </article>
        </div>
      </section>

      <!-- 4. 4 FACTIONS VISUAL POSTER WALL -->
      <section class="ov-factions-section" aria-label="Четыре фракции Интелкории">
        <div class="ov-sec-head">
          <div>
            <div class="ov-sec-kicker">FACTIONS // 4 СТОЛПА СИЛЫ</div>
            <h2 class="ov-sec-title">Стороны конфликта</h2>
          </div>
        </div>
        <div class="ov-factions-grid">
          ${factionsHtml}
        </div>
      </section>

      <!-- 5. INTERACTIVE SERVER QUICK-START TERMINAL -->
      <section class="ov-qs-section" aria-label="Быстрый старт на сервере">
        <div class="ov-sec-head">
          <div>
            <div class="ov-sec-kicker">QUICK START // MC 26.3</div>
            <h2 class="ov-sec-title">Команды, капы и прогрессия</h2>
          </div>
        </div>
        <div class="ov-qs">
          <div class="ov-qs-tabs" role="tablist">
            <button type="button" class="ov-qs-tab active" data-ov-qs="cmd" role="tab" aria-selected="true">Команды /trigger</button>
            <button type="button" class="ov-qs-tab" data-ov-qs="caps" role="tab" aria-selected="false">Капы PvP и Баланса</button>
            <button type="button" class="ov-qs-tab" data-ov-qs="prog" role="tab" aria-selected="false">Прогрессия и Алтари</button>
          </div>
          <div class="ov-qs-panel active" data-ov-qs-panel="cmd">
            <div class="ov-cmd-list">${cmdRowsHtml}</div>
          </div>
          <div class="ov-qs-panel" data-ov-qs-panel="caps">
            <div class="ov-cap-list">${capsHtml}</div>
          </div>
          <div class="ov-qs-panel" data-ov-qs-panel="prog">
            <div class="ov-prog-track">${progHtml}</div>
            <button type="button" class="ov-btn-ghost" data-ov-go="progression">Открыть зачарования и алтари →</button>
          </div>
        </div>
      </section>

      <!-- 6. ANIMATED EDITORIAL KPI STRIP -->
      <section class="ov-kpi-strip" aria-label="Ключевые показатели энциклопедии">
        <div class="ov-kpi-cell">
          <div class="ov-kpi-num" data-ov-count="17" data-ov-dec="0">17</div>
          <div class="ov-kpi-lbl">Боевых чемпионов</div>
        </div>
        <div class="ov-kpi-cell">
          <div class="ov-kpi-num" data-ov-count="192" data-ov-dec="0">192</div>
          <div class="ov-kpi-lbl">Формулы Алхимии</div>
        </div>
        <div class="ov-kpi-cell">
          <div class="ov-kpi-num" data-ov-count="231.2" data-ov-dec="1">231.2</div>
          <div class="ov-kpi-lbl">Медиана PBS <span>(0 crit)</span></div>
        </div>
        <div class="ov-kpi-cell">
          <div class="ov-kpi-num" data-ov-count="81" data-ov-dec="0">81</div>
          <div class="ov-kpi-lbl">Звуков .ogg и 3D VFX</div>
        </div>
      </section>
    `;
  }

  function refreshArchiveProgress() {
    const count = getDecryptedCount();
    const pct = Math.round((count / 17) * 100);
    const fill = document.getElementById('ovArchiveFill');
    const lbl = document.getElementById('ovArchiveCount');
    if (fill) fill.style.width = pct + '%';
    if (lbl) lbl.textContent = `${count} / 17 расшифровано`;
  }

  function animateKpis(root) {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    if (!window.IntersectionObserver) return;
    const nums = Array.from(root.querySelectorAll('[data-ov-count]'));
    if (!nums.length) return;
    let started = false;
    const io = new IntersectionObserver(
      (entries) => {
        if (started || !entries.some((e) => e.isIntersecting)) return;
        started = true;
        io.disconnect();
        nums.forEach((el) => {
          const target = parseFloat(el.getAttribute('data-ov-count'));
          const dec = parseInt(el.getAttribute('data-ov-dec') || '0', 10);
          if (!Number.isFinite(target)) return;
          const startTs = performance.now();
          const dur = 720;
          const step = (ts) => {
            const p = Math.min(1, (ts - startTs) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = (target * eased).toFixed(dec);
            if (p < 1) requestAnimationFrame(step);
            else el.textContent = target.toFixed(dec);
          };
          requestAnimationFrame(step);
        });
      },
      { threshold: 0.2 }
    );
    const strip = root.querySelector('.ov-kpi-strip');
    if (strip) io.observe(strip);
  }

  function bindEvents(root) {
    const kits = getKits();
    const spot = root.querySelector('#ovSpotlight');
    const grid = root.querySelector('#ovRosterGrid');

    function setSpotlight(tag) {
      if (!spot) return;
      const idx = kits.findIndex((k) => k.tag === tag);
      if (idx < 0) return;
      spot.innerHTML = buildSpotlightInner(kits[idx], idx, kits.length);
      if (grid) {
        grid.querySelectorAll('.ov-tile').forEach((t) => {
          t.classList.toggle('active', t.getAttribute('data-ov-tile') === tag);
        });
      }
    }

    // Faction filter tabs
    root.querySelectorAll('[data-ov-fac]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const fac = btn.getAttribute('data-ov-fac');
        playSfx('click');
        root.querySelectorAll('[data-ov-fac]').forEach((b) => b.classList.toggle('active', b === btn));
        let firstVisible = null;
        if (grid) {
          grid.querySelectorAll('.ov-tile').forEach((tile) => {
            const tileFac = tile.getAttribute('data-ov-tile-fac');
            const isCta = tile.classList.contains('ov-tile-cta');
            const show = fac === 'all' || (!isCta && tileFac === fac);
            tile.classList.toggle('is-filtered-out', !show);
            if (show && !isCta && !firstVisible) firstVisible = tile.getAttribute('data-ov-tile');
          });
        }
        if (firstVisible) setSpotlight(firstVisible);
      });
    });

    // Tile hover (desktop fine pointer) + click
    const isFinePointer = window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    if (grid) {
      grid.querySelectorAll('.ov-tile[data-ov-tile]').forEach((tile) => {
        const tag = tile.getAttribute('data-ov-tile');
        tile.addEventListener('click', () => {
          playSfx('click');
          setSpotlight(tag);
        });
        if (isFinePointer) {
          tile.addEventListener('mouseenter', () => {
            setSpotlight(tag);
          });
        }
      });
    }

    // Delegated actions (open kit, open reel, open theater, goView, copy command)
    root.addEventListener('click', (e) => {
      const openKitBtn = e.target.closest('[data-ov-open-kit]');
      if (openKitBtn) {
        e.stopPropagation();
        const tag = openKitBtn.getAttribute('data-ov-open-kit');
        playSfx('click');
        if (typeof window.goView === 'function') window.goView('kits');
        if (typeof window.selectKit === 'function') window.selectKit(tag);
        return;
      }

      const openReelBtn = e.target.closest('[data-ov-open-reel]');
      if (openReelBtn) {
        e.stopPropagation();
        const tag = openReelBtn.getAttribute('data-ov-open-reel');
        playSfx('click');
        if (typeof window.openHeroReel === 'function') window.openHeroReel(tag);
        return;
      }

      const theaterBtn = e.target.closest('[data-ov-theater]');
      if (theaterBtn) {
        e.stopPropagation();
        const mode = theaterBtn.getAttribute('data-ov-theater');
        playSfx('click');
        if (typeof window.openHyperFramesTheater === 'function') {
          window.openHyperFramesTheater(mode === 'shorts' ? 'shorts' : 'trailer');
        }
        return;
      }

      const copyBtn = e.target.closest('[data-ov-copy]');
      if (copyBtn) {
        e.stopPropagation();
        const cmd = copyBtn.getAttribute('data-ov-copy');
        playSfx('click');
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(cmd).catch(() => {});
        }
        copyBtn.classList.add('is-copied');
        copyBtn.textContent = 'Скопировано ✓';
        setTimeout(() => {
          copyBtn.classList.remove('is-copied');
          copyBtn.textContent = 'Копировать';
        }, 1600);
        return;
      }

      const goBtn = e.target.closest('[data-ov-go]');
      if (goBtn) {
        const view = goBtn.getAttribute('data-ov-go');
        playSfx('click');
        if (typeof window.goView === 'function') window.goView(view);
      }
    });

    // Quick-Start tab switcher
    root.querySelectorAll('[data-ov-qs]').forEach((tab) => {
      tab.addEventListener('click', () => {
        const id = tab.getAttribute('data-ov-qs');
        playSfx('click');
        root.querySelectorAll('[data-ov-qs]').forEach((t) => {
          const act = t === tab;
          t.classList.toggle('active', act);
          t.setAttribute('aria-selected', act ? 'true' : 'false');
        });
        root.querySelectorAll('[data-ov-qs-panel]').forEach((p) => {
          p.classList.toggle('active', p.getAttribute('data-ov-qs-panel') === id);
        });
      });
    });

    // Keep archive progress fresh when returning to Overview
    const ov = document.getElementById('view-overview');
    if (ov && window.MutationObserver) {
      new MutationObserver(() => {
        if (ov.classList.contains('active')) refreshArchiveProgress();
      }).observe(ov, { attributes: true, attributeFilter: ['class'] });
    }

    animateKpis(root);
  }

  function mount() {
    const ov = document.getElementById('view-overview');
    if (!ov || document.getElementById('ovStageRoot')) return;

    const root = document.createElement('div');
    root.id = 'ovStageRoot';
    root.className = 'ov-root';
    root.innerHTML = buildMarkup();

    const heroStage = document.getElementById('edHeroStage');
    if (heroStage && heroStage.parentNode === ov) {
      heroStage.insertAdjacentElement('afterend', root);
    } else {
      ov.prepend(root);
    }

    document.body.classList.add('ov-stage-ready');
    bindEvents(root);
  }

  function init() {
    mount();
    // Safety retry in case editorial.js creates #edHeroStage slightly after DOMContentLoaded
    setTimeout(() => {
      const root = document.getElementById('ovStageRoot');
      const heroStage = document.getElementById('edHeroStage');
      if (root && heroStage && heroStage.parentNode === root.parentNode && heroStage.nextElementSibling !== root) {
        heroStage.insertAdjacentElement('afterend', root);
      }
      if (!root) mount();
    }, 180);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

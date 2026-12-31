/* ==========================================================================
   INTELCORIA WIKI — WAVE 3: ТЁМНЫЙ ГРИМУАР ОРДЕНА КОТЛА (ALCHEMY GRIMOIRE)
   Modular script: assets/alchemy-grimoire.js
   Transforms #view-alchemy with:
   1. Animated Live Cauldron Header (#agCauldronStage) + 5 Heat Tiers
   2. «По герою-источнику» Origin Filter Bar (#agHeroOriginBar)
   3. Interactive Toxicity Gauge Simulator (#agToxGauge) + Overdose Veins
   4. Grimoire Editorial Styling Toggle (☾ Тёмный Гримуар / ☀ Пергамент Zine)
   ========================================================================== */

(function initAlchemyGrimoire() {
  'use strict';

  const THEME_STORAGE_KEY = 'intelcoria_alc_grimoire_theme';

  /* ------------------------------------------------------------------------
     DATA: 5 HEAT TIERS (aligned with HEAT_META & Altar Lv.1–Lv.3)
     ------------------------------------------------------------------------ */
  const HEAT_TIERS = [
    {
      id: 'any',
      label: 'Обычный огонь',
      shortLabel: 'Ступень I · Базовый жар',
      color: '#f59e0b',
      color2: '#fbbf24',
      bubDur: '2.8s',
      ringDur: '34s',
      blocks: 'Костёр (горящий), Огонь, Блок магмы',
      bonus: 'Ровное тление (Lv.1–2) · Базовые масла, настойки, мази и дорожные эликсиры',
      altarPreset: 'lv1'
    },
    {
      id: 'soul',
      label: 'Огонь душ',
      shortLabel: 'Ступень II · Призрачный жар',
      color: '#38bdf8',
      color2: '#818cf8',
      bubDur: '2.25s',
      ringDur: '26s',
      blocks: 'Костёр душ (горящий), Огонь душ',
      bonus: 'Lv.3 Резонанс Душ · Призрачные, морозные и душевные формулы (+длительность)',
      altarPreset: 'soul'
    },
    {
      id: 'lava',
      label: 'Лава',
      shortLabel: 'Ступень III · Вулканическое пекло',
      color: '#f97316',
      color2: '#ef4444',
      bubDur: '1.65s',
      ringDur: '18s',
      blocks: 'Лава, Котёл с лавой',
      bonus: 'Lv.3 Горнило Лавы · Огненные, кузнечные и тяжёлые боевые отвары (+сила)',
      altarPreset: 'lava'
    },
    {
      id: 'sculk',
      label: 'Скалк',
      shortLabel: 'Ступень IV · Глубинный резонанс',
      color: '#14b8a6',
      color2: '#22d3ee',
      bubDur: '1.85s',
      ringDur: '22s',
      blocks: 'Скалк-катализатор, Скалк-крикун, Скалк-сенсор, Откалиброванный сенсор',
      bonus: 'Lv.3 Эхо Скалка · Резонансные бомбы, анти-хил яды и смеси контроля',
      altarPreset: 'sculk'
    },
    {
      id: 'arcane',
      label: 'Аркана',
      shortLabel: 'Ступень V · Высшее горнило',
      color: '#c084fc',
      color2: '#f4c542',
      bubDur: '1.4s',
      ringDur: '15s',
      blocks: 'Стол чар, Маяк, Проводник, Бутонизирующий аметист, Якорь возрождения, Яйцо дракона',
      bonus: 'Lv.3 Макс. Резонанс · Пространственные хроно-эссенции и 40 тайных гибридов',
      altarPreset: 'arcane'
    }
  ];

  const SCHOOL_LABELS = {
    all: 'Все школы',
    oil: 'Масла',
    elixir: 'Эликсиры',
    decoction: 'Отвары',
    tincture: 'Настойки',
    poison: 'Яды',
    salve: 'Мази',
    bomb: 'Бомбы',
    essence: 'Эссенции',
    hybrid: 'Скрещённые отвары'
  };

  /* ------------------------------------------------------------------------
     DATA: 17 CHAMPIONS WHO FUEL THE ORDER OF THE CAULDRON
     ------------------------------------------------------------------------ */
  const HERO_ORIGINS = [
    {
      tag: 'sideros',
      name: 'Сидерос',
      color: '#f97316',
      reagent: 'Ферро-пепел и плазма',
      lore: 'Остывающая магнетарная окалина и ферро-пепел с кузни Сидероса разогревают горнила Ордена до плавления стали, питая клинковые масла, разрывные бомбы и плазменные эссенции.',
      primarySchool: 'oil',
      schools: ['oil', 'bomb', 'essence']
    },
    {
      tag: 'prion',
      name: 'Прион',
      color: '#a855f7',
      reagent: 'Радиотрофные споры и яды',
      lore: 'Светящиеся споры из нижних сводов Приона ложатся в основу кросс-пакового анти-хила («Яд Разложения») и затяжных токсичных отваров.',
      primarySchool: 'poison',
      schools: ['poison', 'decoction', 'bomb']
    },
    {
      tag: 'baron',
      name: 'Барон',
      color: '#e11d48',
      reagent: 'Проклятая кровь',
      lore: 'Кипящая проклятая кровь Барона не остывает даже в склянке: из неё варят хищные вампирические отвары и составы, выжигающие чужое исцеление.',
      primarySchool: 'decoction',
      schools: ['decoction', 'poison', 'elixir']
    },
    {
      tag: 'agasya',
      name: 'Агасья',
      color: '#fbbf24',
      reagent: 'Свет милосердия',
      lore: 'Солнечная роса и свет милосердия Агасьи очищают кровь от дурмана, безмолвия и анти-хила — на них держатся «Тоник Ясности», мази и целебные настойки.',
      primarySchool: 'salve',
      schools: ['salve', 'tincture', 'elixir']
    },
    {
      tag: 'freezer',
      name: 'Фризер',
      color: '#38bdf8',
      reagent: 'Кристаллы инея',
      lore: 'Кристаллы вечного инея Фризера стабилизируют варку на Огне душ, создавая морозные масла для клинка, крио-бомбы и охлаждающие эликсиры.',
      primarySchool: 'oil',
      schools: ['oil', 'bomb', 'elixir']
    },
    {
      tag: 'baryon',
      name: 'Барион',
      color: '#6366f1',
      reagent: 'Звёздная стружка и вакуум',
      lore: 'Звёздная стружка и сгустки вакуума Бариона конденсируются только на ступени Арканы, давая гравитационные эссенции и сингулярные гибриды.',
      primarySchool: 'essence',
      schools: ['essence', 'bomb', 'hybrid']
    },
    {
      tag: 'glitch',
      name: 'Глитч',
      color: '#22d3ee',
      reagent: 'Битые искры',
      lore: 'Обломки кода и битые искры Глитча переписывают побочные эффекты формул — из них получают нестабильные эликсиры, сбойные яды и аномальные гибриды.',
      primarySchool: 'elixir',
      schools: ['elixir', 'poison', 'hybrid']
    },
    {
      tag: 'zipper',
      name: 'Зиппер',
      color: '#eab308',
      reagent: 'Озон и молнии',
      lore: 'Нити разрядов и грозовой озон Зиппера ускоряют метаболизм бойца: Орден выгоняет из них стремительные настойки, грозовые масла и шоковые бомбы.',
      primarySchool: 'tincture',
      schools: ['tincture', 'oil', 'bomb']
    },
    {
      tag: 'caster',
      name: 'Кастер',
      color: '#94a3b8',
      reagent: 'Крошка статуй',
      lore: 'Четвёртый Столп спрятал Пять Горнил под ареной; каменная крошка его статуй служит основой «Эликсира Безмолвия», каменных отваров и защитных мазей.',
      primarySchool: 'decoction',
      schools: ['decoction', 'essence', 'salve']
    },
    {
      tag: 'ruben',
      name: 'Рубен',
      color: '#f4c542',
      reagent: 'Чернила Зеркала',
      lore: 'Чернила Зеркала и пыль с циферблата Рубена позволяют разливать само время: они питают хроно-эссенции, эликсиры отката и зеркальные гибриды.',
      primarySchool: 'essence',
      schools: ['essence', 'elixir', 'hybrid']
    },
    {
      tag: 'abilier',
      name: 'Абилиер',
      color: '#818cf8',
      reagent: 'Воск печатей',
      lore: 'Воск запечатанных статей Кодекса Абилиера удерживает активные эффекты от распада и используется в защитных мазях, эликсирах стазиса и чистых настойках.',
      primarySchool: 'salve',
      schools: ['salve', 'elixir', 'tincture']
    },
    {
      tag: 'gojo',
      name: 'Годжо',
      color: '#60a5fa',
      reagent: 'Обратная техника и Бездна',
      lore: 'Отзвуки Обратной техники и Бесконечности Годжо доводят арканные реторты до предела, рождая высшие гибриды, пространственные эссенции и эликсиры барьера.',
      primarySchool: 'hybrid',
      schools: ['hybrid', 'essence', 'elixir']
    },
    {
      tag: 'yuji',
      name: 'Юджи',
      color: '#fb7185',
      reagent: 'Сажа вспышек',
      lore: 'Чёрная сажа вспышек Юджи схватывается на жаре Лавы и Скалка, усиливая сокрушительные боевые отвары, ударные масла и взрывные смеси.',
      primarySchool: 'oil',
      schools: ['oil', 'decoction', 'bomb']
    },
    {
      tag: 'darker',
      name: 'Даркер',
      color: '#7c3aed',
      reagent: 'Дым цепей',
      lore: 'Пепел тени и дым цепей Даркера сгущаются в вязкие яды сковывания, сумеречные настойки и дымовые бомбы для засад.',
      primarySchool: 'poison',
      schools: ['poison', 'tincture', 'bomb']
    },
    {
      tag: 'bleach',
      name: 'Блич',
      color: '#f472b6',
      reagent: 'Лепестки стали',
      lore: 'Пыльца сакуры и лепестки стали Блич превращаются в бритвенные клинковые масла, лёгкие дуэльные настойки и эликсиры скорости взмаха.',
      primarySchool: 'oil',
      schools: ['oil', 'tincture', 'elixir']
    },
    {
      tag: 'avoidance',
      name: 'Авойденс',
      color: '#2dd4bf',
      reagent: 'Тайные гибриды',
      lore: 'Следы фазовых уклонений Авойденс не фиксируются обычным рецептом — из них Орден собирает редкие скрещённые отвары и эликсиры неуловимости.',
      primarySchool: 'hybrid',
      schools: ['hybrid', 'tincture', 'elixir']
    },
    {
      tag: 'gambler',
      name: 'Гэмблер',
      color: '#10b981',
      reagent: 'Рецепты архива',
      lore: 'Краплёные кости и вырванные страницы архива Гэмблера открывают рискованные ставки: эликсиры удачи, непредсказуемые настойки и джекпот-гибриды.',
      primarySchool: 'elixir',
      schools: ['elixir', 'hybrid', 'tincture']
    }
  ];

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

  function getSchoolLabel(schoolKey) {
    if (typeof SCHOOL_THEMES !== 'undefined' && SCHOOL_THEMES[schoolKey] && SCHOOL_THEMES[schoolKey].label) {
      return SCHOOL_THEMES[schoolKey].label;
    }
    return SCHOOL_LABELS[schoolKey] || schoolKey;
  }

  function jumpToCatalogSchool(schoolKey) {
    const catTab = document.querySelector('#alcSubTabs .sub-tab-btn[data-alc="catalog"]');
    if (catTab && !catTab.classList.contains('active')) {
      catTab.click();
    }
    const pill = document.querySelector(`#alcCatBar .cat-pill[data-acat="${schoolKey}"]`);
    if (pill) {
      pill.click();
    }
    const catalogEl = document.getElementById('alc-catalog');
    if (catalogEl) {
      catalogEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  function jumpToHeroDossier(tag) {
    if (!tag) return;
    if (typeof window.goView === 'function') window.goView('kits');
    if (typeof window.selectKit === 'function') window.selectKit(tag);
  }

  /* ------------------------------------------------------------------------
     COMPONENT BUILDERS
     ------------------------------------------------------------------------ */
  function buildCauldronSvg() {
    return `
      <svg class="ag-rune-ring" viewBox="0 0 240 240" aria-hidden="true">
        <defs>
          <path id="agRuneCirclePath" d="M 120,120 m -98,0 a 98,98 0 1,1 196,0 a 98,98 0 1,1 -196,0" />
        </defs>
        <circle cx="120" cy="120" r="110" fill="none" stroke="var(--hc)" stroke-width="1" stroke-dasharray="4 7" opacity="0.55" />
        <circle cx="120" cy="120" r="88" fill="none" stroke="var(--hc)" stroke-width="0.9" opacity="0.32" />
        <text fill="var(--hc)" font-size="9.5" font-family="monospace" letter-spacing="5.5" opacity="0.82">
          <textPath href="#agRuneCirclePath">☉ IGNIS · AQUA · SCULK · ARCANA · ORDO CAULDRON · V4.0 · </textPath>
        </text>
      </svg>

      <svg class="ag-rune-ring-inner" viewBox="0 0 200 200" aria-hidden="true">
        <polygon points="100,14 176,144 24,144" fill="none" stroke="var(--hc)" stroke-width="1.1" opacity="0.45" />
        <polygon points="100,186 176,56 24,56" fill="none" stroke="var(--hc2)" stroke-width="1.1" opacity="0.4" />
        <circle cx="100" cy="100" r="76" fill="none" stroke="var(--hc)" stroke-width="0.8" stroke-dasharray="2 6" opacity="0.5" />
      </svg>

      <svg class="ag-cauldron-svg" viewBox="0 0 200 200" aria-hidden="true">
        <defs>
          <radialGradient id="agBodyGrad" cx="35%" cy="30%" r="72%">
            <stop offset="0%" stop-color="#2a3148" />
            <stop offset="55%" stop-color="#121625" />
            <stop offset="100%" stop-color="#070910" />
          </radialGradient>
          <radialGradient id="agLiquidGrad" cx="50%" cy="45%" r="55%">
            <stop offset="0%" stop-color="#ffffff" stop-opacity="0.72" />
            <stop offset="42%" stop-color="var(--hc)" stop-opacity="0.96" />
            <stop offset="100%" stop-color="var(--hc2)" stop-opacity="0.92" />
          </radialGradient>
        </defs>

        <!-- Under-cauldron Heat Flame -->
        <g class="ag-flame-wrap">
          <ellipse cx="100" cy="184" rx="44" ry="8" fill="var(--hc)" opacity="0.28" />
          <path class="ag-flame-core" d="M72 184 Q80 158 92 170 Q100 146 108 170 Q120 158 128 184 Z" fill="var(--hc)" opacity="0.88" />
          <path d="M84 184 Q92 166 100 159 Q108 166 116 184 Z" fill="#ffffff" opacity="0.62" />
        </g>

        <!-- Cast-Iron Legs -->
        <path d="M62 152 L52 176 L62 178 L72 158 Z" fill="#0d111d" stroke="rgba(255,255,255,0.16)" stroke-width="1" />
        <path d="M138 152 L148 176 L138 178 L128 158 Z" fill="#0d111d" stroke="rgba(255,255,255,0.16)" stroke-width="1" />

        <!-- Side Handles -->
        <path d="M44 106 C26 106 26 130 46 132" fill="none" stroke="#334155" stroke-width="5.5" stroke-linecap="round" />
        <path d="M156 106 C174 106 174 130 154 132" fill="none" stroke="#334155" stroke-width="5.5" stroke-linecap="round" />

        <!-- Cauldron Belly -->
        <path d="M44 90 C36 136 60 166 100 166 C140 166 164 136 156 90 Z" fill="url(#agBodyGrad)" stroke="rgba(255,255,255,0.22)" stroke-width="1.6" />
        <!-- Metallic Specular Arc -->
        <path d="M58 108 C56 130 66 146 80 152" fill="none" stroke="rgba(255,255,255,0.16)" stroke-width="3" stroke-linecap="round" />
        <!-- Arcane Sigil Etched on Belly -->
        <g opacity="0.72">
          <circle cx="100" cy="128" r="14" fill="none" stroke="var(--hc)" stroke-width="1.3" />
          <polygon points="100,117 110,134 90,134" fill="none" stroke="var(--hc)" stroke-width="1.2" />
          <circle cx="100" cy="128" r="2.6" fill="var(--hc)" />
        </g>

        <!-- Rim -->
        <ellipse cx="100" cy="88" rx="60" ry="15" fill="#1e2438" stroke="rgba(255,255,255,0.28)" stroke-width="2" />
        <ellipse cx="100" cy="88" rx="51" ry="11" fill="#090c14" />

        <!-- Bubbling Liquid -->
        <ellipse class="ag-liquid-surface" cx="100" cy="89" rx="48" ry="9.5" fill="url(#agLiquidGrad)" />
        <ellipse class="ag-liquid-glow" cx="100" cy="88" rx="34" ry="4.5" fill="#ffffff" opacity="0.34" />
      </svg>

      <div class="ag-particles" aria-hidden="true">
        <span class="ag-bub b1"></span>
        <span class="ag-bub b2"></span>
        <span class="ag-bub b3"></span>
        <span class="ag-bub b4"></span>
        <span class="ag-bub b5"></span>
        <span class="ag-bub b6"></span>
        <span class="ag-steam s1"></span>
        <span class="ag-steam s2"></span>
        <span class="ag-steam s3"></span>
      </div>
    `;
  }

  function buildVeinsSvg() {
    return `
      <svg class="ag-veins-overlay" viewBox="0 0 800 220" preserveAspectRatio="none" aria-hidden="true">
        <g fill="none" stroke="#4ade80" stroke-linecap="round" opacity="0.58">
          <path d="M0 18 Q55 34 86 72 T154 114 M86 72 Q112 52 146 44 M42 36 Q32 68 58 98" stroke-width="2.2" />
          <path d="M0 198 Q66 176 112 148 T194 128 M112 148 Q138 176 172 192" stroke-width="1.8" />
          <path d="M800 22 Q740 42 706 78 T632 118 M706 78 Q676 54 644 46 M758 42 Q768 74 742 104" stroke-width="2.2" />
          <path d="M800 202 Q732 178 686 150 T604 130 M686 150 Q658 178 622 194" stroke-width="1.8" />
        </g>
      </svg>
    `;
  }

  /* ------------------------------------------------------------------------
     MOUNT & WIRE ALL 4 FEATURES
     ------------------------------------------------------------------------ */
  function mountGrimoire() {
    const viewAlc = document.getElementById('view-alchemy');
    if (!viewAlc || document.getElementById('agGrimoireRoot')) return;

    let currentTheme = 'dark';
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'parchment' || saved === 'dark') currentTheme = saved;
    } catch (_) {}

    let activeHeat = HEAT_TIERS[4]; // Default: Аркана
    let activeHero = HERO_ORIGINS[0]; // Default: Сидерос
    let toxicity = 0;
    let doseHistory = [];

    const root = document.createElement('div');
    root.id = 'agGrimoireRoot';
    root.className = 'ag-grimoire-root';

    const heatBtnsHtml = HEAT_TIERS.map((h) => `
      <button type="button" class="ag-heat-btn ${h.id === activeHeat.id ? 'active' : ''}" data-ag-heat="${h.id}" style="--btn-c:${h.color}">
        <span class="ag-heat-swatch"></span>
        <span>${escHtml(h.label)}</span>
      </button>
    `).join('');

    const heroChipsHtml = HERO_ORIGINS.map((h) => `
      <button type="button" class="ag-hero-chip ${h.tag === activeHero.tag ? 'active' : ''}" data-ag-hero="${h.tag}" style="--cc:${h.color}" title="${escHtml(h.name)} — ${escHtml(h.reagent)}">
        <img class="ag-hero-avatar" src="assets/editorial/${escHtml(h.tag)}_ink.jpg" alt="${escHtml(h.name)}" loading="lazy" />
        <span class="ag-hero-name">${escHtml(h.name)}</span>
      </button>
    `).join('');

    root.innerHTML = `
      <!-- TOP EDITORIAL BAR + GRIMOIRE THEME TOGGLE -->
      <div class="ag-topbar">
        <div class="ag-topbar-meta">
          <span class="ag-folio-tag">ОРДЕН КОТЛА // ГРИМУАР v4.0</span>
          <span class="ag-topbar-sub">5 ступеней жара &bull; 17 источников-чемпионов &bull; 192 формулы</span>
        </div>
        <div class="ag-theme-toggle" id="agThemeToggle" role="group" aria-label="Стиль Гримуара">
          <button type="button" class="ag-theme-btn ${currentTheme === 'dark' ? 'active' : ''}" data-ag-theme="dark">&#9790; Тёмный Гримуар</button>
          <button type="button" class="ag-theme-btn ${currentTheme === 'parchment' ? 'active' : ''}" data-ag-theme="parchment">&#9728; Пергамент (Zine)</button>
        </div>
      </div>

      <!-- 1. ANIMATED LIVE CAULDRON HEADER (#agCauldronStage) -->
      <section class="ag-cauldron-stage" id="agCauldronStage" aria-label="Живой Котёл Ордена">
        <div class="ag-cauldron-info">
          <div class="ag-stage-kicker">
            <span class="ag-stage-dot"></span>
            <span id="agHeatShort">${escHtml(activeHeat.shortLabel)}</span>
          </div>
          <h3 class="ag-stage-title">Тёмный Гримуар <span>Ордена Котла</span></h3>
          <p class="ag-stage-desc">Выберите ступень жара под котлом — пламя, рунический круг и скорость кипения перестроятся в реальном времени, открывая требования к блокам и бонус варки.</p>
          <div class="ag-heat-tiers" role="group" aria-label="5 ступеней жара">
            ${heatBtnsHtml}
          </div>
          <div class="ag-heat-readout">
            <div class="ag-heat-stat">
              <span class="ag-heat-stat-lbl">Игровые блоки жара</span>
              <span class="ag-heat-stat-val" id="agHeatBlocks">${escHtml(activeHeat.blocks)}</span>
            </div>
            <div class="ag-heat-stat">
              <span class="ag-heat-stat-lbl">Бонус варки и формулы</span>
              <span class="ag-heat-stat-val" id="agHeatBonus">${escHtml(activeHeat.bonus)}</span>
            </div>
          </div>
          <div class="ag-heat-actions">
            <button type="button" class="ag-cta-ghost" id="agJumpHeatCatalog">&#9879; Фильтр каталога по этому жару &rarr;</button>
            <button type="button" class="ag-cta-ghost" id="agSyncAltar3d">&#129514; Показать в 3D-Алтаре</button>
          </div>
        </div>
        <div class="ag-cauldron-visual">
          <div class="ag-cauldron-aura"></div>
          ${buildCauldronSvg()}
          <div class="ag-cauldron-badge" id="agCauldronBadge">${escHtml(activeHeat.label)}</div>
        </div>
      </section>

      <!-- 2. CHAMPION ORIGIN FILTER BAR (#agHeroOriginBar) -->
      <section class="ag-panel-card" id="agHeroOriginBar" aria-label="По герою-источнику">
        <div class="ag-panel-head">
          <div>
            <div class="ag-panel-kicker">РЕАГЕНТЫ АРЕНЫ // 17 ЧЕМПИОНОВ-ИСТОЧНИКОВ</div>
            <h3 class="ag-panel-title">По герою-источнику</h3>
          </div>
          <span class="ag-panel-hint">Нажми на чемпиона, чтобы раскрыть его вклад в алхимию и перейти к школе</span>
        </div>
        <div class="ag-hero-strip" id="agHeroStrip">
          ${heroChipsHtml}
        </div>
        <div id="agOriginCardHost"></div>
      </section>

      <!-- 3. INTERACTIVE TOXICITY GAUGE SIMULATOR (#agToxGauge) -->
      <section class="ag-panel-card ag-tox-card" id="agToxGauge" aria-label="Симулятор токсичности">
        ${buildVeinsSvg()}
        <div class="ag-tox-inner">
          <div class="ag-tox-top">
            <div>
              <div class="ag-panel-kicker">МЕТАБОЛИЗМ БОЙЦА // СИМУЛЯТОР ТОКСИЧНОСТИ</div>
              <h3 class="ag-panel-title">Шкала Токсичности (0% — 100%)</h3>
            </div>
            <div class="ag-tox-readout">
              <span class="ag-tox-status" id="agToxStatus">Чистая кровь</span>
              <span class="ag-tox-pct" id="agToxPct">0%</span>
            </div>
          </div>

          <div class="ag-tox-meter-wrap">
            <div class="ag-tox-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="agToxTrack">
              <div class="ag-tox-fill" id="agToxFill"></div>
              <span class="ag-tox-marker m50" aria-hidden="true"></span>
              <span class="ag-tox-marker m75" aria-hidden="true"></span>
            </div>
            <span class="ag-tox-marker-lbl m50">50% Порог</span>
            <span class="ag-tox-marker-lbl m75">75% Передоз!</span>
          </div>

          <div class="ag-tox-controls">
            <button type="button" class="ag-drink-btn" data-ag-dose="15" data-ag-name="Эликсир" style="--dc:#38bdf8">&#129514; Эликсир +15%</button>
            <button type="button" class="ag-drink-btn" data-ag-dose="30" data-ag-name="Отвар" style="--dc:#10b981">&#9879; Отвар +30%</button>
            <button type="button" class="ag-drink-btn" data-ag-dose="25" data-ag-name="Боевой яд" style="--dc:#c084fc">&#9760; Боевой яд +25%</button>
            <button type="button" class="ag-drink-btn" data-ag-dose="45" data-ag-name="Гибрид" style="--dc:#f97316">&#10022; Гибрид +45%</button>
            <button type="button" class="ag-drink-btn is-honey" data-ag-dose="reset" data-ag-name="Белый Мёд">&#127855; Белый Мёд &rarr; 0%</button>
          </div>

          <div class="ag-tox-foot">
            <span id="agToxAdvice">Пейте эликсиры и отвары, чтобы проверить запас выносливости до порога 50% и передоза 75%.</span>
            <span class="ag-tox-log" id="agToxLog">Принято доз: 0</span>
          </div>
        </div>
      </section>
    `;

    // Mount cleanly right after .view-head inside #view-alchemy
    const viewHead = viewAlc.querySelector('.view-head');
    if (viewHead) {
      viewHead.insertAdjacentElement('afterend', root);
    } else {
      viewAlc.prepend(root);
    }

    /* ----------------------------------------------------------------------
       STATE UPDATERS
       ---------------------------------------------------------------------- */
    const stageEl = document.getElementById('agCauldronStage');
    const heatShortEl = document.getElementById('agHeatShort');
    const heatBlocksEl = document.getElementById('agHeatBlocks');
    const heatBonusEl = document.getElementById('agHeatBonus');
    const cauldronBadgeEl = document.getElementById('agCauldronBadge');

    function applyHeatTier(tier, withSound) {
      activeHeat = tier;
      stageEl.style.setProperty('--hc', tier.color);
      stageEl.style.setProperty('--hc2', tier.color2);
      stageEl.style.setProperty('--ag-bub-dur', tier.bubDur);
      stageEl.style.setProperty('--ag-ring-dur', tier.ringDur);
      heatShortEl.textContent = tier.shortLabel;
      heatBlocksEl.textContent = tier.blocks;
      heatBonusEl.textContent = tier.bonus;
      cauldronBadgeEl.textContent = tier.label;

      stageEl.querySelectorAll('[data-ag-heat]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-ag-heat') === tier.id);
      });

      if (withSound) playSfx('bubble');
    }

    stageEl.querySelectorAll('[data-ag-heat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-ag-heat');
        const found = HEAT_TIERS.find((h) => h.id === id);
        if (found) applyHeatTier(found, true);
      });
    });

    const jumpHeatBtn = document.getElementById('agJumpHeatCatalog');
    if (jumpHeatBtn) {
      jumpHeatBtn.addEventListener('click', () => {
        playSfx('click');
        if (typeof window.jumpToHeat === 'function') {
          window.jumpToHeat(activeHeat.id);
        } else {
          jumpToCatalogSchool('all');
        }
      });
    }

    const syncAltarBtn = document.getElementById('agSyncAltar3d');
    if (syncAltarBtn) {
      syncAltarBtn.addEventListener('click', () => {
        playSfx('click');
        const presetBtn = document.querySelector(`#altar3dPresets .altar3d-pbtn[data-preset="${activeHeat.altarPreset}"]`);
        if (presetBtn) presetBtn.click();
        const altarEl = document.getElementById('altar3dCard');
        if (altarEl) altarEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    }

    // 2. Champion Origin Card Renderer
    const originHost = document.getElementById('agOriginCardHost');

    function renderOriginCard(hero) {
      activeHero = hero;
      root.querySelectorAll('[data-ag-hero]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-ag-hero') === hero.tag);
      });

      const primaryLabel = getSchoolLabel(hero.primarySchool);
      const schoolPills = hero.schools.map((sk) => `
        <button type="button" class="ag-school-pill" data-ag-school="${escHtml(sk)}">
          ${escHtml(getSchoolLabel(sk))}
        </button>
      `).join('');

      originHost.innerHTML = `
        <article class="ag-origin-card" style="--cc:${escHtml(hero.color)}">
          <img class="ag-origin-portrait" src="assets/editorial/${escHtml(hero.tag)}_ink.jpg" alt="${escHtml(hero.name)}" />
          <div class="ag-origin-body">
            <div class="ag-origin-head">
              <h4 class="ag-origin-hero">${escHtml(hero.name)}</h4>
              <span class="ag-origin-reagent">&#9879; ${escHtml(hero.reagent)}</span>
            </div>
            <p class="ag-origin-lore">${escHtml(hero.lore)}</p>
            <div class="ag-origin-schools">
              ${schoolPills}
            </div>
          </div>
          <div class="ag-origin-actions">
            <button type="button" class="ag-jump-btn" data-ag-school="${escHtml(hero.primarySchool)}">
              В каталог: ${escHtml(primaryLabel)} &rarr;
            </button>
            <button type="button" class="ag-dossier-btn" data-ag-dossier="${escHtml(hero.tag)}">
              Досье чемпиона
            </button>
          </div>
        </article>
      `;

      originHost.querySelectorAll('[data-ag-school]').forEach((btn) => {
        btn.addEventListener('click', () => {
          playSfx('click');
          jumpToCatalogSchool(btn.getAttribute('data-ag-school'));
        });
      });

      const dossierBtn = originHost.querySelector('[data-ag-dossier]');
      if (dossierBtn) {
        dossierBtn.addEventListener('click', () => {
          playSfx('click');
          jumpToHeroDossier(dossierBtn.getAttribute('data-ag-dossier'));
        });
      }
    }

    root.querySelectorAll('[data-ag-hero]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const tag = btn.getAttribute('data-ag-hero');
        const found = HERO_ORIGINS.find((h) => h.tag === tag);
        if (found) {
          playSfx('click');
          renderOriginCard(found);
        }
      });
    });

    // 3. Toxicity Gauge Simulator
    const toxCard = document.getElementById('agToxGauge');
    const toxPctEl = document.getElementById('agToxPct');
    const toxStatusEl = document.getElementById('agToxStatus');
    const toxFillEl = document.getElementById('agToxFill');
    const toxTrackEl = document.getElementById('agToxTrack');
    const toxAdviceEl = document.getElementById('agToxAdvice');
    const toxLogEl = document.getElementById('agToxLog');

    function updateToxicityUI() {
      toxPctEl.textContent = `${toxicity}%`;
      toxFillEl.style.width = `${toxicity}%`;
      toxTrackEl.setAttribute('aria-valuenow', String(toxicity));

      const isOverdose = toxicity >= 75;
      const isWarn = toxicity >= 50 && toxicity < 75;

      toxCard.classList.toggle('is-warn', isWarn);
      toxCard.classList.toggle('is-overdose', isOverdose);

      if (toxicity === 0) {
        toxStatusEl.textContent = 'Чистая кровь';
        toxAdviceEl.textContent = 'Токсичность на нуле: организм готов к полному боевому стеку зелий и отваров.';
      } else if (toxicity < 50) {
        toxStatusEl.textContent = 'Безопасная зона';
        toxAdviceEl.textContent = 'Стабильный обмен веществ: штрафов нет, запас до порога составляет ' + (50 - toxicity) + '%.';
      } else if (isWarn) {
        toxStatusEl.textContent = 'Порог 50% превышен';
        toxAdviceEl.textContent = 'Кровь кипит от реагентов: ещё ' + (75 - toxicity) + '% — и начнётся передоз. Держи Белый Мёд наготове.';
      } else {
        toxStatusEl.textContent = 'ПЕРЕДОЗ! (' + toxicity + '%)';
        toxAdviceEl.textContent = 'Критическая интоксикация! Зелёные вены пульсируют — срочно сними эффект Белым Мёдом или Печатью Стазиса.';
      }

      if (doseHistory.length === 0) {
        toxLogEl.textContent = 'Принято доз: 0';
      } else {
        const recent = doseHistory.slice(-3).join(' · ');
        toxLogEl.textContent = `Доз: ${doseHistory.length} (${recent})`;
      }
    }

    toxCard.querySelectorAll('[data-ag-dose]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const raw = btn.getAttribute('data-ag-dose');
        const name = btn.getAttribute('data-ag-name') || 'Доза';
        if (raw === 'reset') {
          toxicity = 0;
          doseHistory = [];
          playSfx('bubble');
        } else {
          const delta = parseInt(raw, 10) || 0;
          toxicity = Math.min(100, toxicity + delta);
          doseHistory.push(`${name} +${delta}%`);
          playSfx('bubble');
        }
        updateToxicityUI();
      });
    });

    // 4. Grimoire Editorial Theme Toggle (☾ Тёмный Гримуар / ☀ Пергамент Zine)
    function applyGrimoireTheme(theme, persist) {
      currentTheme = theme === 'parchment' ? 'parchment' : 'dark';
      viewAlc.classList.toggle('ag-theme-parchment', currentTheme === 'parchment');

      root.querySelectorAll('[data-ag-theme]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-ag-theme') === currentTheme);
      });

      // Keep Wave 2 Alchemy Artifacts showcase visually harmonized if present
      const artifactsEl = document.getElementById('lsAlchemyArtifacts');
      if (artifactsEl) {
        const wantPaper = currentTheme === 'parchment';
        artifactsEl.classList.toggle('theme-paper', wantPaper);
        artifactsEl.querySelectorAll('[data-az-theme]').forEach((b) => {
          b.classList.toggle('active', b.getAttribute('data-az-theme') === (wantPaper ? 'paper' : 'obsidian'));
        });
      }

      if (persist) {
        try {
          localStorage.setItem(THEME_STORAGE_KEY, currentTheme);
        } catch (_) {}
      }
    }

    root.querySelectorAll('[data-ag-theme]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-ag-theme');
        applyGrimoireTheme(next, true);
        playSfx('click');
      });
    });

    // Initial render
    applyHeatTier(activeHeat, false);
    renderOriginCard(activeHero);
    updateToxicityUI();
    applyGrimoireTheme(currentTheme, false);

    // Public API for cross-module integration
    window.IntelcoriaAlchemyGrimoire = {
      setHeat(heatId) {
        const found = HEAT_TIERS.find((h) => h.id === heatId);
        if (found) applyHeatTier(found, true);
      },
      selectHero(tag) {
        const found = HERO_ORIGINS.find((h) => h.tag === tag);
        if (found) renderOriginCard(found);
      },
      setTheme(theme) {
        applyGrimoireTheme(theme, true);
      },
      getToxicity() {
        return toxicity;
      }
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', mountGrimoire);
  } else {
    mountGrimoire();
  }
})();

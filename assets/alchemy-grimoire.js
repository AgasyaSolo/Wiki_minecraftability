/* ==========================================================================
   INTELCORIA WIKI — ALCHEMIA (MINIMALIST OBSIDIAN x CRIMSON)
   Modular script: assets/alchemy-grimoire.js
   Mounts streamlined top chrome inside #view-alchemy (top cauldron banner removed;
   lower #alcSubTabs, 192 formulas, synergies, 3D altar & cauldron stay intact):
   1. Slim Editorial Topbar (.ag-topbar) + Obsidian / Paper toggle (#agThemeToggle)
   2. 17-Champion Origin Filter Strip (#agHeroOriginBar) + Origin Dossier Card
   3. Compact Linear Toxicity Gauge Simulator (#agToxGauge)
   ========================================================================== */

(function initAlchemyGrimoire() {
  'use strict';

  const THEME_STORAGE_KEY = 'intelcoria_alc_grimoire_theme';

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
      color: '#e11d48',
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
      color: '#e5e0d5',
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
      color: '#94a3b8',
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
      color: '#cbd5e1',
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
     MOUNT & WIRE MINIMALIST ALCHEMY CHROME
     ------------------------------------------------------------------------ */
  function mountGrimoire() {
    const viewAlc = document.getElementById('view-alchemy');
    if (!viewAlc || document.getElementById('agGrimoireRoot')) return;

    let currentTheme = 'dark';
    try {
      const saved = localStorage.getItem(THEME_STORAGE_KEY);
      if (saved === 'parchment' || saved === 'dark') currentTheme = saved;
    } catch (_) {}

    let activeHero = HERO_ORIGINS[0];
    let toxicity = 0;
    let doseHistory = [];

    const root = document.createElement('div');
    root.id = 'agGrimoireRoot';
    root.className = 'ag-grimoire-root';

    const heroChipsHtml = HERO_ORIGINS.map((h) => `
      <button type="button" class="ag-hero-chip ${h.tag === activeHero.tag ? 'active' : ''}" data-ag-hero="${h.tag}" style="--cc:${h.color}" title="${escHtml(h.name)} — ${escHtml(h.reagent)}">
        <img class="ag-hero-avatar" src="assets/editorial/${escHtml(h.tag)}_ink.jpg" alt="${escHtml(h.name)}" loading="lazy" />
        <span class="ag-hero-name">${escHtml(h.name)}</span>
      </button>
    `).join('');

    root.innerHTML = `
      <!-- 1. SLIM EDITORIAL TOPBAR + THEME TOGGLE -->
      <div class="ag-topbar">
        <div class="ag-topbar-meta">
          <span class="ag-folio-tag">ALCHEMIA // MC 26.3</span>
          <span class="ag-topbar-sub">17 источников &bull; 192 формулы &bull; 40 тайн</span>
        </div>
        <div class="ag-theme-toggle" id="agThemeToggle" role="group" aria-label="Стиль Гримуара">
          <button type="button" class="ag-theme-btn ${currentTheme === 'dark' ? 'active' : ''}" data-ag-theme="dark">Обсидиан</button>
          <button type="button" class="ag-theme-btn ${currentTheme === 'parchment' ? 'active' : ''}" data-ag-theme="parchment">Бумага</button>
        </div>
      </div>

      <!-- 2. 17-CHAMPION ORIGIN FILTER STRIP (#agHeroOriginBar) -->
      <section class="ag-panel-card" id="agHeroOriginBar" aria-label="По герою-источнику">
        <div class="ag-panel-head">
          <div>
            <div class="ag-panel-kicker">ИСТОЧНИКИ РЕАГЕНТОВ // 17 ЧЕМПИОНОВ</div>
            <h3 class="ag-panel-title">По герою-источнику</h3>
          </div>
          <span class="ag-panel-hint">Выберите чемпиона для перехода к школе</span>
        </div>
        <div class="ag-hero-strip" id="agHeroStrip">
          ${heroChipsHtml}
        </div>
        <div id="agOriginCardHost"></div>
      </section>

      <!-- 3. COMPACT LINEAR TOXICITY GAUGE (#agToxGauge) -->
      <section class="ag-panel-card ag-tox-card" id="agToxGauge" aria-label="Симулятор токсичности">
        <div class="ag-tox-inner">
          <div class="ag-tox-top">
            <div class="ag-tox-heading">
              <span class="ag-panel-kicker">ТОКСИЧНОСТЬ</span>
              <span class="ag-tox-sep" aria-hidden="true">/</span>
              <span class="ag-tox-sub">Метаболизм бойца</span>
            </div>
            <div class="ag-tox-readout">
              <span class="ag-tox-status" id="agToxStatus">Чисто</span>
              <span class="ag-tox-pct" id="agToxPct">0%</span>
            </div>
          </div>

          <div class="ag-tox-meter-wrap">
            <div class="ag-tox-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0" id="agToxTrack">
              <div class="ag-tox-fill" id="agToxFill"></div>
              <span class="ag-tox-marker m50" aria-hidden="true"></span>
              <span class="ag-tox-marker m75" aria-hidden="true"></span>
            </div>
            <div class="ag-tox-scale" aria-hidden="true">
              <span class="ag-tox-marker-lbl m0">0%</span>
              <span class="ag-tox-marker-lbl m50">50% порог</span>
              <span class="ag-tox-marker-lbl m75">75% передоз</span>
              <span class="ag-tox-marker-lbl m100">100%</span>
            </div>
          </div>

          <div class="ag-tox-bar-foot">
            <div class="ag-tox-controls">
              <button type="button" class="ag-drink-btn" data-ag-dose="15" data-ag-name="Эликсир">Эликсир <span>+15%</span></button>
              <button type="button" class="ag-drink-btn" data-ag-dose="25" data-ag-name="Боевой яд">Яд <span>+25%</span></button>
              <button type="button" class="ag-drink-btn" data-ag-dose="30" data-ag-name="Отвар">Отвар <span>+30%</span></button>
              <button type="button" class="ag-drink-btn is-accent" data-ag-dose="45" data-ag-name="Гибрид">Гибрид <span>+45%</span></button>
              <button type="button" class="ag-drink-btn is-honey" data-ag-dose="reset" data-ag-name="Белый Мёд">Белый Мёд <span>0%</span></button>
            </div>
          </div>

          <div class="ag-tox-foot">
            <span id="agToxAdvice">Организм готов к боевому стеку зелий и отваров.</span>
            <span class="ag-tox-log" id="agToxLog">Доз: 0</span>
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
       CHAMPION ORIGIN CARD RENDERER
       ---------------------------------------------------------------------- */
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
              <span class="ag-origin-reagent">${escHtml(hero.reagent)}</span>
            </div>
            <p class="ag-origin-lore">${escHtml(hero.lore)}</p>
            <div class="ag-origin-schools">
              ${schoolPills}
            </div>
          </div>
          <div class="ag-origin-actions">
            <button type="button" class="ag-jump-btn" data-ag-school="${escHtml(hero.primarySchool)}">
              ${escHtml(primaryLabel)} &rarr;
            </button>
            <button type="button" class="ag-dossier-btn" data-ag-dossier="${escHtml(hero.tag)}">
              Досье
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

    /* ----------------------------------------------------------------------
       COMPACT LINEAR TOXICITY GAUGE SIMULATOR
       ---------------------------------------------------------------------- */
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
        toxStatusEl.textContent = 'Чисто';
        toxAdviceEl.textContent = 'Организм готов к полному боевому стеку зелий и отваров.';
      } else if (toxicity < 50) {
        toxStatusEl.textContent = 'Норма';
        toxAdviceEl.textContent = `Штрафов нет. Запас до порога 50%: ${50 - toxicity}%.`;
      } else if (isWarn) {
        toxStatusEl.textContent = 'Порог 50%';
        toxAdviceEl.textContent = `Повышенная нагрузка: до передоза осталось ${75 - toxicity}%. Держите Белый Мёд наготове.`;
      } else {
        toxStatusEl.textContent = 'Передоз';
        toxAdviceEl.textContent = `Критическая интоксикация (${toxicity}%). Снимите эффект Белым Мёдом или Печатью Стазиса.`;
      }

      if (doseHistory.length === 0) {
        toxLogEl.textContent = 'Доз: 0';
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
        } else {
          const delta = parseInt(raw, 10) || 0;
          toxicity = Math.min(100, toxicity + delta);
          doseHistory.push(`${name} +${delta}%`);
        }
        playSfx('bubble');
        updateToxicityUI();
      });
    });

    /* ----------------------------------------------------------------------
       THEME TOGGLE (Обсидиан / Бумага)
       ---------------------------------------------------------------------- */
    function applyGrimoireTheme(theme, persist) {
      currentTheme = theme === 'parchment' ? 'parchment' : 'dark';
      viewAlc.classList.toggle('ag-theme-parchment', currentTheme === 'parchment');

      root.querySelectorAll('[data-ag-theme]').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-ag-theme') === currentTheme);
      });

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
    renderOriginCard(activeHero);
    updateToxicityUI();
    applyGrimoireTheme(currentTheme, false);

    // Public API (setHeat safely delegates to catalog heat filter if available)
    window.IntelcoriaAlchemyGrimoire = {
      setHeat(heatId) {
        if (typeof window.jumpToHeat === 'function') {
          window.jumpToHeat(heatId);
        }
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

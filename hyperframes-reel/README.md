# Intelcoria — HyperFrames Motion Video Suite (`16:9` + `9:16` + 17 Hero Reels)

Автономный пакет детерминированных HTML-проектов моушн-видео формата **HyperFrames** (`30fps`, GSAP 3) с процедурным Web Audio саундтреком (`reel-audio.js`) для вики **Intelcoria**.

## 1. Widescreen Трейлер `16:9` — [`index.html`](index.html)

- **Параметры:** `1920×1080`, `30fps`, `18.0s`, `data-composition-id="intelcoria-reel"` (`window.__timelines["intelcoria-reel"]`).
- **Сцены:** Монументальный титул *«ИНТЕЛКОРИЯ // ТЕТАРХИЯ»* → Четыре Столпа → *Зов сквозь Разлом — Сидерос & Рубен* → Финальный локап *«17 ЧЕМПИОНОВ • 4 ФРАКЦИИ • 190 ФОРМУЛ АЛХИМИИ»*.

## 2. Вертикальный Short `9:16` — [`short-sideros-ruben.html`](short-sideros-ruben.html)

- **Параметры:** `1080×1920`, `30fps`, `15.0s`, `data-composition-id="intelcoria-short-sr"` (`window.__timelines["intelcoria-short-sr"]`).
- **Сцены:** Изумрудно-обсидиановая сетка → анимированные чат-баблы Сидероса и Рубена с аудио-волной → 35мм кадры Kodak → вертикальный локап и 4 герба.

## 3. Персональный 10-секундный Reel для всех 17 чемпионов — [`hero.html`](hero.html)

- **Параметры:** `1920×1080`, `30fps`, `10.0s`, `data-composition-id="intelcoria-hero-reel"` (`window.__timelines["intelcoria-hero-reel"]`).
- **Использование:** передайте `?tag=<champion>` (по умолчанию `sideros`):
  - `hero.html?tag=sideros`
  - `hero.html?tag=ruben&autoplay=1`
  - `hero.html?tag=glitch&autoplay=1`
  - Поддерживаются все 17 тегов: `abilier`, `agasya`, `avoidance`, `baron`, `baryon`, `bleach`, `caster`, `darker`, `freezer`, `gambler`, `glitch`, `gojo`, `prion`, `ruben`, `sideros`, `yuji`, `zipper`.
- **Сцены:**
  - `0.0s – 2.5s`: Контурное гигантское имя + `01..17` + штамп Кодекса + плёночное зерно.
  - `2.5s – 6.2s`: Editorial `_ink.jpg` портрет в концентрических SVG-кольцах + цитата героя.
  - `6.2s – 8.5s`: 35мм кадр Kodak (`_scene.jpg`) + Power Fantasy Peak + 5-осевые полосы статов.
  - `8.5s – 10.0s`: Герб фракции + локап героя + `ИНТЕЛКОРИЯ // MC 26.3`.

## 4. Вертикальный Short `9:16` «Domain Clash → BSOD» — [`short-domain-clash.html`](short-domain-clash.html)

- **Параметры:** `1080×1920`, `30fps`, `15.0s`, `data-composition-id="intelcoria-short-dc"` (`window.__timelines["intelcoria-short-dc"]`), `?autoplay=1`.
- **«Годжо vs Юдзи: Domain Clash → Глитч сносит всё BSOD-ом!»**
  - `0.0s – 3.5s`: Годжо — «Необъятная Бездна» (`domain_void`).
  - `3.5s – 7.2s`: Юдзи — «Храм Злобы», арки-разрезы (`domain_shrine`).
  - `7.2s – 12.0s`: Глитч перехватывает домены — полнокадровый `ERR_DOMAIN_OVERFLOW // 0x00` (`bsod_crash`) + реплика «Классные у вас Домены…».
  - `12.0s – 15.0s`: Локап «3-WAY DOMAIN CLASH • ИНТЕЛКОРИЯ» + 4 герба фракций.

## 5. Универсальный движок 9:16 Shorts (6 роликов) — [`shorts.html`](shorts.html)

- **Параметры:** `1080×1920`, `30fps`, `15.0s`, `data-composition-id="intelcoria-shorts"` (`window.__timelines["intelcoria-shorts"]`), `?id=<slug>&autoplay=1`.
- **Доступные 6 Shorts** (переключатель `← Пред. / 1..6 / След. →` в нижней панели):
  1. `sideros-ruben` — Сидерос & Рубен: Зов сквозь Разлом
  2. `domain-clash` — Годжо vs Юдзи → Глитч BSOD (`ERR_DOMAIN_OVERFLOW // 0x00`)
  3. `sideros-baryon` — Сидерос vs Барион: Сбежавший Цикл
  4. `abilier-glitch` — Абилиер vs Глитч: Статья Ноль vs Alt+F4
  5. `baron-gambler` — Барон vs Гэмблер: Кровавый Долг & Джекпот
  6. `freezer-prion` — Фризер vs Прион: −270° против Короля Спор

## Масштабирование и стартовые сигнатурные звуки

- Все плееры считают `scale = min(ширина / W, (высота − панель) / H)` при загрузке, `resize` и изменении высоты панели: кадр не обрезается в любом `iframe`, панель управления не перекрывает контент.
- Зерно пленки — статичная CSS-текстура (без SVG `feTurbulence`), движение только через GPU `transform`.
- `reel-audio.js` теперь содержит сигнатурные кью: `domain_void`, `domain_shrine`, `bsod_crash`, `sakura_blade`, `tokamak_charge`, `gravity_drop`, `coin_flip` (+ алиасы `tokamak`, `katana`, `void`, `coin`, `bsod`, `blood`, `spark`, `frost`); в `hero.html` у каждого чемпиона свой звук.

## Синхронизированный звук (`reel-audio.js`) и предпросмотр

Все 3 плеера подключены к процедурному движку [`reel-audio.js`](reel-audio.js) (без внешних `.mp3`): тёмный синт-бас дрон, ритмический пульс, нарастания (sweep) и саб-бас импакты на склейках сцен, а также уникальные тембры героев (часовые тики Рубена, цифровой глитч, плазменный гул Сидероса, хрустальный перезвон).

В панели предпросмотра доступны:
- **PLAY / PAUSE** (`Space`), **Scrubber**, кнопки сцен **S1–S4**, покадровый шаг (`←` / `→`);
- **🔊 Звук ВКЛ / 🔇** и ползунок громкости;
- В `hero.html` — быстрый переключатель всех 17 чемпионов;
- Параметр `?autoplay=1` запускает проигрывание сразу (для встроенного «Кинотеатра HyperFrames»).

> Панель предпросмотра и звук автоматически отключаются в headless-режиме рендера (`window.__HYPERFRAMES__`, `navigator.webdriver` или `?render=1`).

## Рендер в MP4 через HyperFrames

Запускайте из директории `D:\Wiki_minecraftability`:

```bash
# 16:9 Трейлер (1920x1080, 18s)
npx hyperframes render hyperframes-reel/index.html --out hyperframes-reel/intelcoria-reel.mp4

# 9:16 Вертикальный Short (1080x1920, 15s)
npx hyperframes render hyperframes-reel/short-sideros-ruben.html --out hyperframes-reel/short-sideros-ruben.mp4

# 9:16 Domain Clash → BSOD (1080x1920, 15s)
npx hyperframes render hyperframes-reel/short-domain-clash.html --out hyperframes-reel/short-domain-clash.mp4

# Персональный 10s Reel любого героя (1920x1080, 10s)
npx hyperframes render "hyperframes-reel/hero.html?tag=ruben" --out hyperframes-reel/hero-ruben.mp4
```

<a id="top"></a>

<div align="center">

  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./public/brand/logo-dark.svg" />
    <img src="./public/brand/logo.svg" alt="LayerLoop logo" width="420" />
  </picture>

  <h1>🧊 LayerLoop</h1>

  <h3>Learn to solve the 3x3 cube with a coach written in Python. It shows each step of the layer method, lights the pieces it moves and says why, knows the exact fewest moves for short puzzles, and reviews every solve, in 2D or 3D, in the browser through Pyodide and as a desktop game for macOS and Windows.</h3>

  <p>
    <a href="https://nitzanm23.github.io/layerloop/">
      <img src="https://img.shields.io/badge/🎮_Play_Now-Live_Demo-4CAF50?style=for-the-badge" alt="Play the live demo" />
    </a>
    <a href="https://github.com/nitzanm23/layerloop/releases/latest">
      <img src="https://img.shields.io/badge/⬇️_Download-macOS_&_Windows-FF6A1F?style=for-the-badge" alt="Download the desktop game" />
    </a>
  </p>

  <p>
    <img src="https://img.shields.io/badge/Python-3776AB?logo=python&logoColor=white" alt="Python" />
    <img src="https://img.shields.io/badge/Pyodide-654FF0?logo=webassembly&logoColor=white" alt="Pyodide" />
    <img src="https://img.shields.io/badge/pywebview-3776AB?logo=python&logoColor=white" alt="pywebview" />
    <img src="https://img.shields.io/badge/TypeScript-3178C6?logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Three.js-000000?logo=threedotjs&logoColor=white" alt="Three.js" />
    <img src="https://img.shields.io/badge/Vite-646CFF?logo=vite&logoColor=white" alt="Vite" />
    <img src="https://img.shields.io/badge/PyInstaller-3776AB?logo=python&logoColor=white" alt="PyInstaller" />
    <img src="https://img.shields.io/badge/Tests-pytest_+_Vitest-0A9EDC?logo=pytest&logoColor=white" alt="Tested with pytest and Vitest" />
    <a href="https://github.com/nitzanm23/layerloop/actions/workflows/ci.yml">
      <img src="https://github.com/nitzanm23/layerloop/actions/workflows/ci.yml/badge.svg" alt="CI status" />
    </a>
  </p>

</div>

<p align="center">
  <img src="./docs/demo.gif" alt="LayerLoop demo: a guided solve in 3D, where the coach lights the pieces of each step and the camera turns to show them, a turn of the player's own and an undo, then a switch to the flat 2D net in the middle of the solve" width="640" />
</p>

---

## 🎯 Overview

**LayerLoop** teaches the 3x3 cube the way most people learn it: the layer method, in eight small stages, from a daisy of white edges to the last corners turning into place. A coach sits beside the cube. It shows the next step, lights the pieces that step moves, explains why it comes next, and writes the step's moves as chips that tick off as you play them. Play your own way and it plans again from wherever the cube is.

There are four ways to play: a guided solve with the coach's step always on screen, a free solve where the coach waits until you ask, twelve short puzzles, and a daily puzzle. For the puzzles, the coach knows the exact fewest moves, so it can say after every turn whether it was one of the best. Eight lessons in the Academy teach the notation, the pieces, and each stage with its algorithm. Every solve ends with a review: a score out of 100 with the rule for each part written beside it, and a note on what to try next.

The game is one Python package. The cube, the search, the method, the coach, the scoring, the puzzles, and the lessons all live in `python/src/layerloop/`, behind one JSON call. On the [website](https://nitzanm23.github.io/layerloop/app/) that package runs in the browser through Pyodide, in a Web Worker. The [desktop game](#-getting-started) runs it in the computer's own Python and shows the game in a pywebview window, packed with PyInstaller into a `.dmg` and a Windows installer. The screen itself is TypeScript, and only draws, animates, and plays sound. The `layerloop` command line solves any scramble from a terminal.

> **Scope:** A portfolio demonstration. The installers are not signed with a paid Apple or Microsoft certificate yet, so the first launch needs one extra click (the [product page](https://nitzanm23.github.io/layerloop/#download) shows how). The score describes one solve. It is not a measure of intelligence, and speed never counts.

---

## 🎮 How to Play

1. **Turn the cube:** Drag a sticker to turn its layer, tap the move pad under the cube, or press a face letter. The cube stays with yellow on top and green in front.
2. **Follow the coach:** The step card names the stage, explains the step, and shows its moves as chips. The pieces it moves are lit, and an arrow shows the next turn. In 3D the camera turns to show the lit pieces when they are out of sight.
3. **Hear how each turn went:** A full solve says **On the route** or **Own way**, and the stage rail moves only forward. A puzzle says **Best move** or **Detour**, with the moves it added and the better move.
4. **Ask for help when you need it:** **Hint** shows the next step. **Enter** plays the coach's next move. **Show me** plays the rest with a reason for each step, and then the solve is not scored. **Undo** is free.
5. **Read the review:** A solve opens the review with the score, the stars, the four parts of the score with their rules, every move colored by the coach's verdict, and a note.

| Key                     | Action                                  |
| ----------------------- | --------------------------------------- |
| `U` `R` `F` `D` `L` `B` | Turn that face clockwise                |
| `Shift` + a face        | Turn it counterclockwise                |
| `Backspace`, `Ctrl+Z`   | Undo                                    |
| `Shift+Ctrl+Z`          | Redo                                    |
| `H`, `Enter`            | Hint, play the coach's next move        |
| `N`, `V`, `?`           | Start over, switch 2D and 3D, shortcuts |

---

## ✨ Features

- **A coach for the whole solve:** The method's planner finds the next step from any cube, not just from the route it suggested. The coach shows the step, lights its pieces, and writes each algorithm twice: the letters to play on the cube as it sits, and the algorithm as learned, with that side facing you.
- **An exact coach for short puzzles:** Up to 8 moves from solved, the coach knows the true distance, so a best move counts down by one and a detour says how many moves it added and which move was better.
- **A stage rail that only moves forward:** Algorithms break earlier layers for a moment and put them back. Progress is a mark of the stage and the pieces done in it that only advances, so the rail never jumps back in the middle of an algorithm.
- **A review you can check by hand:** Solved (30), economy against the coach's number of moves (40), focus, meaning moves not taken straight back (20), and playing without hints or undo (10). Each line shows its rule and the numbers that went into it.
- **The Academy:** Eight lessons, each with something to read beside a cube with the pieces lit, a demonstration that plays one move at a time with its moves as chips, a cube to work on with the coach, and one question.
- **Four ways to play:** A guided solve, a free solve, twelve puzzles from 2 to 7 moves, and a daily puzzle seeded by the date, the same for everyone.
- **2D and 3D:** The 2D view is an SVG net that shows all six faces at once. The 3D cube is drawn with Three.js, with rounded pieces and glossy stickers, and loads only when it is chosen. Both turn a layer from a drag on a sticker.
- **Desktop game:** A native window for macOS and Windows, with saves in the app data folder and its own icon in the Dock and on the taskbar.
- **Sound without files:** Every sound is made with the Web Audio API: a click for a turn, a double click for a half turn, a chord for a solve.
- **English and Hebrew:** The product page, the web game, and the desktop game all come in both languages, with a Hebrew product page at [`/he/`](https://nitzanm23.github.io/layerloop/he/) and a right to left game. The coach's reasons, the eight lessons, the stage names, and the reviews are written by the engine in Hebrew too. A first visit follows the browser's or the system's language, the choice in Settings is remembered, and the Windows installer speaks Hebrew on a Hebrew Windows.
- **Accessible:** All eighteen moves are real buttons with labels, the whole game works from the keyboard, the coach's notes are read out by screen readers, and reduced motion turns off the animation.

---

## 🧠 Technical Highlights

- **A cube as 54 sticker ids:** The state is a tuple in which position `i` holds the sticker that started there, and a sticker's color is its id divided by 9. The 18 moves are permutations generated from 3D geometry, not typed by hand, and a turn is one `operator.itemgetter` call.
- **Exact distances by meeting in the middle:** A table of every cube within four turns of solved (46,741 of them) is built once with breadth-first search. A depth-limited search of four more turns from the player's cube meets it, which gives the true distance up to 8 moves. Repeated faces and one order of opposite faces are pruned, so 8 moves take about a third of a second, in Pyodide too.
- **A planner, not a script:** `method.py` finds each step from the cube in front of it. The daisy uses IDA* with per-sticker distance tables that protect the petals already up. The corners try both hands and every turn of the top. The last layer runs a breadth-first search over short sequences of the stage's algorithm. About 137 moves on average and about 13 ms a plan, and a test solves 500 random scrambles.
- **No whole-cube rotations:** The game never turns the cube as a whole, so an algorithm written with green in front is relabeled for the side it works on (`R U R' U'` with orange in front is `B U B' U'`). The coach's text gives both forms.
- **One package, two ways to run it:** `engine.py` puts every call the screen makes behind `Engine.call(name, args)`: JSON in, JSON out, and only names on an allowlist. The web app runs it in a Web Worker with Pyodide, and the desktop app calls it through pywebview's `js_api`. The screen sees one `Engine` interface with two classes behind it, `BrowserEngine` and `DesktopEngine`.
- **The page replays the moves itself, and a test holds it to Python:** The screen animates a turn from its own copy of the geometry, then shows Python's state. A test plays moves through Pyodide and checks the page's replay sticker for sticker.
- **Standard library only:** The engine needs nothing but Python itself, so Pyodide loads no extra packages. The product page doesn't load Python at all: its self-solving cube plays a solve the Python coach recorded into `src/content/tour.json`, and a test fails if that file drifts from the coach.
- **Every turn goes through Python, in order:** Turns are chained, so a quick second key waits for the first turn to land, and at most four can wait, so mashing a key doesn't pile up moves.
- **One view interface:** The 2D net and the 3D cube implement the same `CubeView`: show a cube, animate a turn, light some stickers, show an arrow, and report a drag as a move. Switching views swaps one object, so the game never notices.
- **Three.js on demand:** The 3D view is a dynamic import, so the 2D game never downloads Three.js. The build check fails if Three.js ever lands in the first download. The 3D scene renders only when something moves.
- **Saves that can't break the game:** Saved data is checked field by field by `progress.py` when it loads, and anything damaged falls back to the default. In the desktop app, Python writes each save to a temporary file and moves it into place, so a crash never leaves half a save.
- **Installers built in CI:** On a version tag, GitHub Actions builds the app with PyInstaller on macOS (Apple silicon and Intel) and Windows, runs `--self-test` on each build (the bundled game, a puzzle and a guided solve played through the engine, a save, and a load), then makes the `.dmg` images and an Inno Setup installer and publishes a release.
- **The engine speaks both languages:** The coach's reasons, the method's steps, the review, and the game names come from templates in `words.py`, and the lessons' Hebrew lies over the English steps in `lessons_he.py`, so the cubes, tasks, and answers stay in one place. `Engine.set_language` switches every answer after it, and saved history is named in the current language when progress loads. Tests check that every template has a Hebrew partner with the same values, and every lesson step has its Hebrew.
- **One page source, typed messages:** `index.html` is the English product page and marks its text with `data-i18n` keys. A Vite plugin (`scripts/hebrew-page.ts`) builds `/he/` from the finished English page with the Hebrew from `src/i18n/page-he.ts`, sets it right to left, and fails the build if a key has no Hebrew. The screens build themselves from typed English and Hebrew catalogs (`src/i18n/messages.ts`), so TypeScript checks that both languages take the same values. Changing the language rebuilds the open screen without reloading Python.
- **Right to left, with the notation left to right:** The layout mirrors through logical CSS sides, and arrows that point back or forward turn round. The cube, the move pad, the chips, and every algorithm inside Hebrew text stay left to right, since `R U R' U'` is written that way in every language. Fredoka and Assistant follow the Latin fonts in the stack and download only where Hebrew shows.
- **A quiet console:** Pyodide makes a shared memory as it loads, for a sleep this project never uses, and browsers warn about that on any site that isn't cross-origin isolated, which GitHub Pages can't be. The build changes that one line so the memory is made on first use (`scripts/lazy-memory.mjs`, with a test).

---

## 🏗️ Architecture

```mermaid
flowchart LR
    package["python/src/layerloop<br/>cube, search, method, coach,<br/>review, session, puzzles, lessons, engine"] --> worker["src/app/engine/worker.ts<br/>Pyodide in a Web Worker"]
    package --> desktop["layerloop/desktop<br/>pywebview window, save files"]
    package --> cli["layerloop command<br/>solve, fewest, daily, scramble"]
    package --> tour["src/content/tour.json<br/>the recorded solve"]
    worker --> screens["src/app<br/>screens, 2D and 3D views"]
    desktop --> screens
    tour --> site["index.html<br/>product page, downloads"]
```

| Part                            | Responsibility                                                                           | Runs on               |
| ------------------------------- | ---------------------------------------------------------------------------------------- | --------------------- |
| `python/src/layerloop/`         | The cube, exact search, the layer method, the coach, reviews, sessions, puzzles, lessons | Python 3.12+, Pyodide |
| `python/src/layerloop/desktop/` | The pywebview window, the save files, the API the page calls, the self-test              | macOS, Windows, Linux |
| `src/app/engine/`               | The engine's types, its browser and desktop classes, and the Pyodide worker              | Browser, desktop game |
| `src/app/screens/`              | Home, puzzles, the Academy, the play screen, and the lesson player                       | Browser, desktop game |
| `src/app/cube/`                 | The geometry both views share, the 2D net, the 3D cube, the isometric cube, and its tour | Browser, desktop game |
| `src/app/ui/`                   | Dialogs, the review, the shortcuts, the credit lines, the confetti                       | Browser, desktop game |
| `src/i18n/`                     | The language machinery, the screens' messages, the Hebrew product page text              | Browser, desktop game |
| `src/site/`                     | The product page's self-solving cube, its Menu button, and its download button           | Browser               |
| `packaging/`                    | The PyInstaller spec, app icons, the Windows installer, the macOS disk image             | GitHub Actions        |

### Why the screen has no UI framework

The screen is plain TypeScript, with no React. Most of what it shows is the cube, which Three.js draws in 3D, or a flat net in 2D, and both animate every turn with their own code. Around it are four screens, addressed by the URL hash, and a few dialogs: each screen is a function that fills the page and returns a cleanup. A framework such as React would be the usual choice for the menus and dialogs of a larger app, and [MaskLight](https://github.com/nitzanm23/masklight#moving-the-editor-to-react-130) shows that move in 1.3.0. Here the cube is the work, and the screens around it stay small enough to build directly.

---

## 🧪 Testing

**131 Python tests** with pytest, and **72 TypeScript tests** with Vitest:

```bash
cd python && pytest    # the cube, the search, the method, the coach, the content, the engine, the desktop app
npm test               # the package inside Pyodide, the app against it in a simulated browser, the pages
```

| File                                 | What it checks                                                                                                                                                                      |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `python/tests/test_cube.py`          | Turns, known orders of sequences, inverses, seeded scrambles, notation, pieces found anywhere, stickers back into a cube, refused cubes                                             |
| `python/tests/test_search.py`        | The table's known counts, the meeting in the middle against plain search, short real solutions, the checkerboard, the superflip refused                                             |
| `python/tests/test_method.py`        | Every scramble solved with each stage in order, algorithms from any side, the corner cycle, and the edge swap, skipped stages                                                       |
| `python/tests/test_coach.py`         | Best moves and detours, taking back, out of reach, the route coach, forward-only progress, undo and redo, Show me, the review's rules                                               |
| `python/tests/test_content.py`       | Each puzzle's fewest moves, the daily puzzle, game ids, the lessons' tasks, questions and stars, saved data with damaged entries                                                    |
| `python/tests/test_engine.py`        | Every call through `Engine.call` as JSON: the allowlist, a puzzle to its review, a guided step, undo, redo, hints, closed sessions                                                  |
| `python/tests/test_saved_content.py` | The product page's recorded solve matches the method and solves the cube                                                                                                            |
| `python/tests/test_hebrew.py`        | Every template with a Hebrew partner, the coach, the method, the review, and the lessons in Hebrew, the engine after set_language, history named in the language                    |
| `python/tests/test_cli.py`           | The `layerloop` command: solve, fewest, the daily puzzle, refused input                                                                                                             |
| `python/tests/test_store.py`         | Saving and loading, damaged and refused saves, no temporary files left, each system's app data folder                                                                               |
| `python/tests/test_app.py`           | The desktop API and its errors, the engine through it, the self-test on a complete and a broken build, the app's command line                                                       |
| `tests/python.test.ts`               | The package inside Pyodide, in Node, with the worker's own glue code, the answers' shapes, and the page's replay against Python's cube                                              |
| `tests/lazy-memory.test.ts`          | The change to Pyodide's shared memory, made against the real Pyodide file                                                                                                           |
| `tests/app.test.ts`                  | The app in happy-dom against the real engine in Pyodide: routing, a puzzle to its review, detours, hints, undo, a guided step, lessons, the game in Hebrew, and the language switch |
| `tests/i18n.test.ts`                 | The Hebrew product page, the first visit script, how the game picks its language, both catalogs, the tour in both languages, the font preloads                                      |
| `tests/ui.test.ts`                   | Every keyboard shortcut, the cube's moves and orders, layers, which move a drag on a sticker makes, and the home screen's main button                                               |
| `tests/pages.test.ts`                | Both pages' heads, icons, the download links, the footer, the lessons as the engine names them, the sitemap, and the version in 3 places                                            |
| `tests/menu.test.ts`                 | The Menu button on narrow screens: hidden without the script, opens with focus on the first link, closes on Escape, a link, or a click outside                                      |

CI also runs Ruff and mypy in strict mode on the Python package, on Python 3.12 and 3.14.

---

## 🧰 Tech Stack

- **Python 3.12+**, standard library only, for the whole game engine
- **Pyodide 314** (Python 3.14 in WebAssembly), in a Web Worker, for the web game
- **pywebview 6** for the desktop window, **PyInstaller** for the app, **Inno Setup** for the Windows installer
- **TypeScript 6.0 (strict)** and **Vite 8** for the screen, with no UI framework
- **Three.js** for the 3D cube, loaded on demand
- **Fonts:** Unbounded and Hanken Grotesk, and Fredoka and Assistant for Hebrew, self-hosted with Fontsource
- **pytest**, **Ruff**, **mypy** (strict), **Vitest** with **happy-dom**, **ESLint 10 + typescript-eslint**, **Prettier**
- **GitHub Actions:** Python checks, site checks, HTML validation, Lighthouse CI, GitHub Pages deployment, and release builds for macOS and Windows

---

## 📁 Project Structure

```text
layerloop/
├── index.html              # the product page (and /he/ built from it): hero, the method, the coach, downloads
├── app/index.html          # the game, on the website and in the desktop app
├── python/
│   ├── src/layerloop/       # cube, search, method, coach, review, session, puzzles, lessons,
│   │   │                   # progress, engine (the JSON calls), content, cli, words and
│   │   │                   # lessons_he (the Hebrew)
│   │   └── desktop/        # app (window), api, store (save files), selftest, icon
│   ├── scripts/            # write_content.py: records the product page's solve
│   ├── tests/              # pytest tests
│   └── pyproject.toml      # package, Ruff, mypy, pytest settings
├── src/
│   ├── app/                # app (routing, settings, dialogs), store, sound, keys, dom
│   │   ├── engine/         # types, protocol, glue, the Pyodide worker, browser and desktop engines
│   │   ├── screens/        # home, menus (puzzles, Academy, new solves), play, lesson
│   │   ├── cube/           # geometry, the 2D net, the 3D cube, the isometric cube, the tour
│   │   └── ui/             # dialog, review, help, credit, confetti
│   ├── content/            # tour.json, the solve the Python coach recorded, in both languages
│   ├── i18n/               # the language, the screens' messages, the Hebrew product page text
│   ├── site/               # the product page's script, Menu button, and download platform
│   └── styles/             # tokens, base, cube, site, and app/ (screens, play, dialogs, narrow)
├── packaging/              # PyInstaller spec, app icons, Inno Setup script, disk image script
├── scripts/                # hebrew-page.ts, prepare-python.mjs (Pyodide into public/python/), lazy-memory.mjs, verify-build.mjs
├── tests/                  # Vitest tests
├── docs/                   # demo GIF, screenshots, signatures
├── public/                 # logo, icons, screenshots for the product page, social preview, manifest, sitemap
└── .github/                # CI and release workflows, Dependabot, html-validate, and Lighthouse settings
```

---

## 🚀 Getting Started

### The desktop game

Download it from the [releases page](https://github.com/nitzanm23/layerloop/releases/latest): a `.dmg` for macOS 14 or later (Apple silicon or Intel), or an installer for Windows 10 or 11. To run it from the source instead, build the game into the package first:

```bash
npm ci
npm run build:desktop
pip install -e "./python[desktop]"
layerloop-desktop
```

While working on the game, `npm run dev:desktop` serves it with hot reload, and `layerloop-desktop --ui http://localhost:5174/ --debug` shows it in the app's window with the real engine and save files behind it and the web inspector open. `layerloop-desktop --data <folder>` keeps the saves in another folder.

### The engine from a terminal

The package works on its own, with nothing but Python 3.12+:

```bash
pip install -e ./python
layerloop solve "R U F' D2 L B'"   # the layer method's route, step by step, with reasons
layerloop fewest "R U F' D2"       # the exact fewest moves, up to 8
layerloop daily 2026-12-20         # the daily puzzle for a date
layerloop scramble                 # a fresh 25-move scramble
```

### The website and the web game

Requires Node.js 24 (see `.nvmrc`) or 22.13+:

```bash
npm ci
npm run dev
```

`npm run dev`, `npm run build`, and `npm test` first copy Pyodide from `node_modules` into `public/python/`. Then open the address Vite prints (usually `http://localhost:5173`), and `/app/` for the game.

| Command                 | Purpose                                                           |
| ----------------------- | ----------------------------------------------------------------- |
| `npm run dev`           | Development server for the product page and the web game          |
| `npm run dev:desktop`   | Development server for the desktop app's game (port 5174)         |
| `npm test`              | Run the TypeScript tests, and the package inside Pyodide          |
| `npm run check`         | Type check, ESLint, Prettier check, and tests                     |
| `npm run build`         | Type check, production build to `dist/`, and build verification   |
| `npm run build:desktop` | Build the game into `python/src/layerloop/desktop/ui/`            |
| `npm run content`       | Record the product page's solve again after a change to the coach |
| `npm run preview`       | Serve the production build                                        |

### CI, deployment & releases

Every push and pull request runs [`ci.yml`](.github/workflows/ci.yml) with two jobs. The Python job runs Ruff, mypy, and pytest on Python 3.12 and 3.14. The site job runs `npm run check`, the production build with `DEPLOY_BASE=/layerloop/`, the desktop build, `html-validate` on both pages, and Lighthouse CI, which fails the run if Accessibility, Best Practices, or SEO drop below 95, if Performance drops below 80 on the median of three runs, or if a page's JavaScript outgrows its budget. Pushes to `main` that pass both publish that same `dist/` folder to GitHub Pages.

A version tag runs [`release.yml`](.github/workflows/release.yml), which builds, self-tests, and packs the app on three runners and publishes a GitHub release. To release, raise the version in `python/pyproject.toml`, `python/src/layerloop/__init__.py`, and `package.json` (a test checks they match), then:

```bash
git tag -s v1.1.1 -m "LayerLoop 1.1.1" && git push origin v1.1.1
```

Dependabot opens grouped quarterly updates for npm, pip, and the workflows' actions.

---

## 📸 Screenshots

<table>
  <tr>
    <td width="64%" valign="top"><img src="./docs/screenshots/play-3d.jpg" alt="A guided solve in 3D: the white corners stage, the corner the coach is talking about lit while the rest of the cube steps back, an arrow for R' on the right face, and the step card with its moves as chips" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile-play.jpg" alt="A guided solve on a phone in 2D: the flat net with the white-green edge lit and an arrow on the left face, the stage rail, and the coach's step under it" width="100%" /></td>
    <td width="18%" valign="top"><img src="./docs/screenshots/mobile-3d.jpg" alt="A puzzle on a phone in 3D, with the coach's hint naming one of the shortest moves" width="100%" /></td>
  </tr>
</table>

<details>
  <summary>More views (2D, home, the review, a lesson, the Academy, puzzles, the product page)</summary>
  <br />
  <img src="./docs/screenshots/play-2d.jpg" alt="A guided solve in 2D: the net with the white-green-red corner lit, an arrow for U on the top face, and the step for the left hand's L' U' L U" width="49%" />
  <img src="./docs/screenshots/home.jpg" alt="The home screen: the title, a cube that scrambles and solves itself with the coach's reason underneath, and the five ways to play" width="49%" />
  <img src="./docs/screenshots/review.jpg" alt="The review after a puzzle: a score of 91, two stars, the four parts of the score with their rules, a note on the first detour, and every move as a chip colored by the coach's verdict" width="49%" />
  <img src="./docs/screenshots/lesson.jpg" alt="The lesson on white corners: a demonstration in 3D in the middle of a move, with each step's caption and its moves as chips" width="49%" />
  <img src="./docs/screenshots/academy.jpg" alt="The Academy: eight lessons with their stars" width="49%" />
  <img src="./docs/screenshots/puzzles.jpg" alt="The puzzles: today's daily puzzle and the set of twelve, each with a drawing of its scrambled cube, its fewest moves, and the best result" width="49%" />
  <img src="./docs/screenshots/mobile-home.jpg" alt="The home screen on a phone" width="24%" />
  <img src="./docs/screenshots/product-page.jpg" alt="The product page: the headline Solve the cube, one layer at a time, the play and download buttons, and the self-solving cube" width="49%" />
</details>

---

## 🔭 Possible Improvements

- Signing and notarizing the installers with an Apple Developer ID and a Windows code signing certificate, so the first launch needs no extra click.
- Your own cube in the game: type in its colors, or point a phone's camera at it, and let the coach solve it from there. The engine can already read a cube from its colors.
- An intermediate track after the beginner's method: the first two layers together (F2L), then the last layer in two looks.
- Browser end-to-end tests (for example Playwright) that drag stickers in the real 2D and 3D views.
- Caching Pyodide with a service worker, so a second visit starts Python without downloading it again.

---

## 🙏 Credits & License

- **Artwork:** The logo, the mark, and the app icon are my own design.
- **Sounds:** Made in the browser with the Web Audio API. There are no audio files.
- **Libraries:** Pyodide (MPL 2.0, with the one change in `scripts/lazy-memory.mjs` made at build time), Three.js (MIT), pywebview (BSD), PyInstaller (GPL 2.0 with an exception that allows any license for the apps it builds).
- **Fonts:** Unbounded, Hanken Grotesk, Fredoka, and Assistant (all OFL 1.1, self-hosted with [Fontsource](https://fontsource.org/)).
- **The puzzle:** The cube was invented by Ernő Rubik in 1974. Rubik's Cube is a trademark of Spin Master Ltd. LayerLoop is not affiliated with it. The layer method taught here is the common beginner's method, in its daisy form.
- **License:** My own code is released under the [MIT License](LICENSE). Third-party assets above keep their own terms.

---

## 👤 About Me

<div align="center">

  <h3>NM Dev · Nitzan Mizrachi</h3>

  <p>
    <a href="https://nm-dev.com">
      <img src="https://img.shields.io/badge/Portfolio-Visit-FF5722?style=for-the-badge&logo=google-chrome&logoColor=white" alt="Visit my portfolio" />
    </a>
    <a href="https://www.linkedin.com/in/nitzan-mizrachi/">
      <img src="https://img.shields.io/badge/LinkedIn-Connect-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white" alt="Connect on LinkedIn" />
    </a>
    <a href="mailto:nitzanm23@gmail.com">
      <img src="https://img.shields.io/badge/Email-Contact-D14836?style=for-the-badge&logo=gmail&logoColor=white" alt="Contact by email" />
    </a>
    <a href="https://github.com/nitzanm23">
      <img src="https://img.shields.io/badge/GitHub-Profile-181717?style=for-the-badge&logo=github&logoColor=white" alt="View my GitHub profile" />
    </a>
  </p>

  <table align="center">
    <tr>
      <td align="center">
        <img src="./docs/branding/ascii-signature.png" alt="NM Dev ASCII signature" width="250" />
      </td>
      <td align="center">
        <img src="./docs/branding/handwritten-signature.png" alt="Nitzan Mizrachi handwritten signature" width="250" />
      </td>
    </tr>
  </table>

  <p><a href="#top">⬆ Back to top</a></p>

</div>

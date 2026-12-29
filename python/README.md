# layerloop

The game engine of [LayerLoop](https://github.com/nitzanm23/layerloop), which teaches the 3x3
cube with a coach. The cube, the exact search, the layer method, the coach, the scoring, the
puzzles and the lessons are all here, in plain Python with only the standard library. The web
game runs this package in the browser with Pyodide, and the desktop app runs it in the
computer's own Python and shows the game's page in a native window.

```bash
pip install -e ./python
layerloop solve "R U F' D2 L B'"      # the layer method's route, step by step, with reasons
layerloop fewest "R U F' D2"          # the exact fewest moves, up to 8
```

| Module        | What it does                                                                             |
| ------------- | ---------------------------------------------------------------------------------------- |
| `cube.py`     | The cube as 54 sticker ids, the 18 moves from 3D geometry, notation, pieces, scrambles     |
| `search.py`   | The exact distance up to 8 moves: a table 4 moves out from solved, met by a 4-move search |
| `method.py`   | The layer method's eight stages, and the planner that finds the next step from any cube   |
| `coach.py`    | The verdict on each turn (best, detour, undo, out of reach, own way) and hints            |
| `review.py`   | The score out of 100, its four parts with their rules, the stars, and the notes            |
| `session.py`  | One game in progress: turns, undo and redo, hints, the next step, Show me                 |
| `puzzles.py`  | The puzzle set, the daily puzzle, guided and free solves from a seed                      |
| `lessons.py`  | The Academy's eight lessons                                                               |
| `progress.py` | Checks saved progress and settings, and records games and lessons                         |
| `engine.py`   | Every call the page makes, as JSON in and JSON out, through an allowlist                  |
| `content.py`  | The self-solving cube's solve, recorded for the product page                              |
| `cli.py`      | The `layerloop` command                                                                   |

## The desktop app

`desktop/` shows the game's page, built into `desktop/ui/` by `npm run build:desktop`, in a
pywebview window, and keeps progress and settings in a save file in the user's app data folder.

```bash
npm ci && npm run build:desktop      # from the repository root
pip install -e "./python[desktop]"
layerloop-desktop                     # open the game
layerloop-desktop --self-test         # check the built app without a window
```

| Module                | What it does                                                                     | Needs     |
| --------------------- | -------------------------------------------------------------------------------- | --------- |
| `desktop/app.py`      | The window, the command line, and the app's name and icon on macOS               | pywebview |
| `desktop/api.py`      | What the page calls through `window.pywebview.api`: the engine, load, save, versions | Nothing |
| `desktop/store.py`    | The save files: one JSON file per kind, written through a temporary file         | Nothing   |
| `desktop/selftest.py` | Checks the bundled page, plays a puzzle and a guided solve, saves and loads      | Nothing   |

The save folder is `~/Library/Application Support/LayerLoop` on macOS, `%APPDATA%\LayerLoop` on
Windows, and `$XDG_DATA_HOME/layerloop` (or `~/.local/share/layerloop`) on Linux. `--data <folder>`
uses another folder.

```bash
pip install -e ".[dev]"
pytest && ruff check . && ruff format --check . && mypy
```

"""LayerLoop: learn to solve the 3x3 cube with a coach, written in Python.

The cube, the solving method, the coach, the scoring, the puzzles, and the lessons all live in
this package, and engine.py puts them behind one JSON call. The web game runs this same package
in the browser with Pyodide, and the desktop app (the desktop subpackage) runs it in the
computer's own Python and shows the game's page in a native window. The page itself is
TypeScript, and only draws, animates, and plays sound.

    cube, search          the stickers and the 18 turns, and the exact fewest moves close to solved
    method, coach         the layer-by-layer method with reasons, and the verdict on every move
    review, session       the score of a game, and one game in progress
    puzzles, lessons      what there is to play, and the Academy
    progress, engine      saved data, and the calls the page makes
"""

__version__ = "1.1.1"

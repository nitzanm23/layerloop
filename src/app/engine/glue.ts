/**
 * LayerLoop: the Python the web app's worker runs once at start.
 *
 * One Engine for the page, and one function that runs its calls. Arguments come in as JSON
 * text and answers go back the same way, exactly as pywebview passes them on the desktop. The
 * tests run this same text in Pyodide under Node.
 */

export const GLUE = `
from layerloop.engine import Engine

engine = Engine()

def call(name, args):
    return engine.call(name, args)
`;

"""Lets the command line run with python -m layerloop, the same as the layerloop command."""

import sys

from .cli import main

if __name__ == "__main__":
    sys.exit(main())

"""Writes src/content/tour.json, the self-solving cube the product page plays, in each language.

Run it from the repository root (npm run content) after a change to the method. The
Python tests fail while the saved file is out of date.
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "python" / "src"))

from layerloop.content import tours  # noqa: E402

TARGET = ROOT / "src" / "content" / "tour.json"


def main() -> int:
    """Writes the file and says where."""
    text = json.dumps(tours(), indent=2, ensure_ascii=False)
    TARGET.write_text(text + "\n", encoding="utf-8")
    print(f"Wrote {TARGET.relative_to(ROOT)}")
    return 0


if __name__ == "__main__":
    sys.exit(main())

"""LayerLoop: desktop app, API, and self-test tests."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

from layerloop import __version__
from layerloop.desktop import app, selftest
from layerloop.desktop.api import DesktopApi
from layerloop.desktop.store import Store


def built_ui(folder: Path) -> Path:
    """A ui folder shaped like the output of npm run build:desktop."""
    (folder / "assets").mkdir(parents=True)
    (folder / "brand").mkdir()
    (folder / "assets" / "index-a1.js").write_text("// game", encoding="utf-8")
    (folder / "assets" / "index-b2.css").write_text("/* styles */", encoding="utf-8")
    (folder / "brand" / "logo-dark.svg").write_text("<svg/>", encoding="utf-8")
    (folder / "index.html").write_text(
        '<script type="module" crossorigin src="./assets/index-a1.js"></script>'
        '<link rel="stylesheet" crossorigin href="./assets/index-b2.css">',
        encoding="utf-8",
    )
    return folder


def test_api_saves_loads_and_reports_errors(tmp_path: Path) -> None:
    api = DesktopApi(Store(tmp_path))
    text = json.dumps({"best": {}})
    assert api.save("progress", text) is None
    assert api.load("progress") == text
    assert api.save("progress", "{broken") == {"error": "The save is not JSON"}
    assert api.load("secrets") is None


def test_api_reports_its_versions(tmp_path: Path) -> None:
    versions = DesktopApi(Store(tmp_path)).versions()
    assert versions["Engine"] == __version__
    assert set(versions) == {"Engine", "Python", "pywebview"}


def test_api_runs_the_engine_and_returns_errors_as_data(tmp_path: Path) -> None:
    api = DesktopApi(Store(tmp_path))
    answer = api.call("start", json.dumps(["puzzle-1"]))
    assert isinstance(answer, str)
    assert json.loads(answer)["game"]["reference"] == 2
    assert api.call("turn", json.dumps([99, "U"])) == {
        "error": "This game is closed. Open it again from the menu."
    }
    assert "error" in api.call("os_system", "[]")


def test_no_api_parameter_shadows_javascripts_arguments() -> None:
    # pywebview turns each method into a JavaScript function with the same parameter names, and
    # that function reads the built-in "arguments", which a parameter of that name would hide.
    import inspect

    for name, method in inspect.getmembers(DesktopApi, inspect.isfunction):
        if not name.startswith("_"):
            assert "arguments" not in inspect.signature(method).parameters


def test_self_test_passes_on_a_complete_build(tmp_path: Path) -> None:
    assert selftest.run(built_ui(tmp_path / "ui")) == 0


def test_self_test_fails_when_a_script_is_missing(tmp_path: Path) -> None:
    ui = built_ui(tmp_path / "ui")
    (ui / "assets" / "index-a1.js").unlink()
    assert selftest.run(ui) == 1


def test_self_test_fails_without_the_game(tmp_path: Path) -> None:
    assert selftest.run(tmp_path / "missing") == 1


def test_main_runs_the_self_test(monkeypatch: pytest.MonkeyPatch, tmp_path: Path) -> None:
    monkeypatch.setattr(app, "UI", built_ui(tmp_path / "ui"))
    assert app.main(["--self-test"]) == 0


def test_main_explains_a_missing_build(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path, capsys: pytest.CaptureFixture[str]
) -> None:
    monkeypatch.setattr(app, "UI", tmp_path / "ui")
    assert app.main([]) == 1
    assert "npm run build:desktop" in capsys.readouterr().err


def test_main_ignores_the_argument_macos_adds() -> None:
    assert app.main(["-psn_0_12345", "--self-test"]) in (0, 1)


def test_brand_macos_changes_nothing_elsewhere(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(sys, "platform", "linux")
    assert app.brand_macos() is False


def test_the_icon_ships_with_the_package() -> None:
    assert app.ICON.is_file()
    assert app.ICON.read_bytes().startswith(b"\x89PNG")

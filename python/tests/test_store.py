"""LayerLoop: save file tests."""

from __future__ import annotations

import json
import sys
from pathlib import Path

import pytest

from layerloop.desktop import store
from layerloop.desktop.store import MAX_BYTES, SaveError, Store


def test_saves_and_loads_each_kind(tmp_path: Path) -> None:
    saves = Store(tmp_path / "LayerLoop")
    for kind in ("progress", "settings"):
        text = json.dumps({"kind": kind})
        saves.save(kind, text)
        assert saves.load(kind) == text
        assert (tmp_path / "LayerLoop" / f"{kind}.json").read_text(encoding="utf-8") == text


def test_loads_nothing_before_the_first_save(tmp_path: Path) -> None:
    assert Store(tmp_path).load("progress") is None


def test_ignores_a_damaged_file(tmp_path: Path) -> None:
    (tmp_path / "progress.json").write_text("{half a save", encoding="utf-8")
    assert Store(tmp_path).load("progress") is None


def test_refuses_unknown_kinds_bad_json_and_huge_saves(tmp_path: Path) -> None:
    saves = Store(tmp_path)
    with pytest.raises(SaveError):
        saves.save("../escape", "{}")
    with pytest.raises(SaveError):
        saves.save("progress", "{not json")
    with pytest.raises(SaveError):
        saves.save("progress", json.dumps("x" * MAX_BYTES))
    assert list(tmp_path.iterdir()) == []


def test_leaves_no_temporary_files(tmp_path: Path) -> None:
    saves = Store(tmp_path)
    for index in range(5):
        saves.save("settings", json.dumps({"volume": index / 10}))
    assert sorted(path.name for path in tmp_path.iterdir()) == ["settings.json"]


@pytest.mark.parametrize(
    ("system", "variable", "expected"),
    [
        ("darwin", None, Path("Library/Application Support/LayerLoop")),
        ("win32", "APPDATA", Path("LayerLoop")),
        ("linux", "XDG_DATA_HOME", Path("layerloop")),
    ],
)
def test_uses_each_systems_app_data_folder(
    monkeypatch: pytest.MonkeyPatch,
    tmp_path: Path,
    system: str,
    variable: str | None,
    expected: Path,
) -> None:
    monkeypatch.setattr(sys, "platform", system)
    monkeypatch.setattr(Path, "home", lambda: tmp_path)
    if variable:
        monkeypatch.setenv(variable, str(tmp_path))
    assert store.default_folder() == tmp_path / expected

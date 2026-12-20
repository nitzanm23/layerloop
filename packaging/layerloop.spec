# LayerLoop: the PyInstaller build of the desktop app.
#
# Run from the repository root, after "npm run build:desktop" and installing ./python[build]:
#
#     pyinstaller packaging/layerloop.spec
#
# It makes dist/LayerLoop/ (Windows, a folder with LayerLoop.exe) or dist/LayerLoop.app (macOS).
# The game's built files are data files, so they are collected here: PyInstaller only follows
# Python imports. The release workflow then runs the build with --self-test, which fails if any
# of them is missing.

import os
import sys

from PyInstaller.utils.hooks import collect_data_files

from layerloop import __version__

MAC = sys.platform == "darwin"
# Paths in a spec file are read from the folder it runs in, so these start from the spec's own
ICONS = os.path.join(SPECPATH, "icons")

a = Analysis(
    [os.path.join(SPECPATH, "launch.py")],
    datas=collect_data_files("layerloop"),
    # Never used by LayerLoop, and large
    excludes=["tkinter", "matplotlib", "IPython", "pytest", "numpy"],
)
pyz = PYZ(a.pure)

exe = EXE(
    pyz,
    a.scripts,
    [],
    exclude_binaries=True,
    name="LayerLoop",
    console=False,
    icon=os.path.join(ICONS, "layerloop.icns" if MAC else "layerloop.ico"),
)

coll = COLLECT(exe, a.binaries, a.datas, name="LayerLoop")

if MAC:
    app = BUNDLE(
        coll,
        name="LayerLoop.app",
        icon=os.path.join(ICONS, "layerloop.icns"),
        bundle_identifier="com.nm-dev.layerloop",
        version=__version__,
        info_plist={
            "CFBundleDisplayName": "LayerLoop",
            "CFBundleShortVersionString": __version__,
            "NSHighResolutionCapable": True,
            "LSMinimumSystemVersion": "14.0",
            "LSApplicationCategoryType": "public.app-category.puzzle-games",
        },
    )

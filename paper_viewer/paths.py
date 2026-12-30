"""Locate the per-installation data directory."""

from __future__ import annotations

import json
import os
import sys
from pathlib import Path
from tempfile import NamedTemporaryFile


def data_dir() -> Path:
    root = Path(sys.executable).parent if getattr(sys, "frozen", False) else Path(__file__).resolve().parents[1]
    override = os.environ.get("PAPER_PDF_VIEWER_DATA_DIR")
    if override:
        folder = Path(override)
        folder.mkdir(parents=True, exist_ok=True)
        return folder
    local = Path(os.getenv("LOCALAPPDATA", Path.home()))
    for folder in (root / "data", local / "PaperPdfViewer"):
        try:
            if folder.parent == local:
                folder = _adopt_legacy_folder(local / "PaperPdfReader", folder)
            folder.mkdir(parents=True, exist_ok=True)
            with NamedTemporaryFile(dir=folder):
                pass
            return folder
        except OSError as error:
            last_error = error
    raise last_error


def _adopt_legacy_folder(legacy: Path, folder: Path) -> Path:
    """Carry over the folder used up to 0.5.0. When it cannot be renamed, it stays in use as it is."""
    if folder.exists() or not legacy.is_dir():
        return folder
    try:
        return legacy.rename(folder)
    except OSError:
        return legacy


def write_json(path: Path, data: dict) -> None:
    with NamedTemporaryFile(dir=path.parent, delete=False, mode="w", encoding="utf-8") as temp:
        draft = Path(temp.name)
        try:
            json.dump(data, temp, ensure_ascii=False, indent=2)
            temp.close()
            os.replace(draft, path)
        finally:
            draft.unlink(missing_ok=True)

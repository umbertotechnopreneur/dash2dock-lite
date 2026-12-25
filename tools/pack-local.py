"""Package Dash2Dock Locale in a staging directory, preserving upstream metadata in git."""

import argparse
import json
import subprocess
from pathlib import Path
from shutil import copyfile

ROOT = Path(__file__).resolve().parents[1]
UUID = "dash2dock-locale@vibeware.local"
RUNTIME_DIRS = ("apps", "effects", "preferences", "schemas", "themes", "ui")
EXECUTABLES = {"apps/empty-trash.sh", "apps/recents.js"}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("destination", type=Path, help="Existing staging directory")
    args = parser.parse_args()
    target = args.destination.resolve(strict=True) / UUID
    target.mkdir()

    source_files = list(ROOT.glob("*.js"))
    source_files.extend(ROOT / name for name in ("LICENSE", "stylesheet.css"))
    for directory in RUNTIME_DIRS:
        source_files.extend(path for path in (ROOT / directory).rglob("*") if path.is_file())

    for source in source_files:
        relative = source.relative_to(ROOT)
        if source.name in {"eslint.config.js", "gschemas.compiled"}:
            continue
        destination = target / relative
        destination.parent.mkdir(parents=True, exist_ok=True)
        copyfile(source, destination)
        destination.chmod(0o755 if relative.as_posix() in EXECUTABLES else 0o644)

    metadata = json.loads((ROOT / "metadata.json").read_text())
    metadata.update({
        "name": "Dash2Dock Locale",
        "uuid": UUID,
        "description": "Dock animato locale con diagnostica per GNOME Shell.",
        "version": 101,
        "version-name": "100 Locale 2",
        "local-apps-icon-name": "starred-symbolic",
    })
    (target / "metadata.json").write_text(json.dumps(metadata, indent=2) + "\n")
    subprocess.run(["glib-compile-schemas", "--strict", target / "schemas"], check=True)
    print(target)


if __name__ == "__main__":
    main()

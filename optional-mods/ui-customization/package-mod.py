"""Package UI Customization with its first-run defaults."""
import argparse
from pathlib import Path
from zipfile import ZIP_DEFLATED, ZipFile


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('output', type=Path)
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)

    mod = Path(__file__).resolve().parent
    files = [mod.parent / 'unity-hook-api.js', mod / 'main.js', mod / 'mod.json']
    files.extend(sorted((mod / 'defaults').glob('*.json')))
    with ZipFile(args.output / 'UI-Customization.zip', 'w', ZIP_DEFLATED) as archive:
        for file in files:
            archive.write(file, file.relative_to(mod.parent))


if __name__ == '__main__':
    main()

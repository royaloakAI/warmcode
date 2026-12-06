"""Derive platform icon formats from the transparent WarmCode mark.

Run from the repository root with Pillow installed. The source art is kept in
packages/desktop/icons/warmcode-source.png so every channel can be rebuilt.
"""

from pathlib import Path
from PIL import Image, ImageFilter

desktop = Path(__file__).resolve().parents[1]
source = Image.open(desktop / "icons" / "warmcode-source.png").convert("RGBA")
source.putalpha(source.getchannel("A").point(lambda value: 255 if value >= 128 else 0).filter(ImageFilter.MedianFilter(3)))
source.save(desktop / "icons" / "warmcode-source.png")
opaque = Image.new("RGBA", source.size, "#16171b")
opaque.alpha_composite(source)

for channel in ("prod", "beta", "dev"):
    folder = desktop / "icons" / channel
    for file in folder.rglob("*.png"):
        with Image.open(file) as old:
            size = old.size
        image = opaque if "ios" in file.parts or ("android" in file.parts and file.name != "ic_launcher_foreground.png") else source
        image.resize(size, Image.Resampling.LANCZOS).save(file)

    source.resize((1024, 1024), Image.Resampling.LANCZOS).save(folder / "icon.png")
    source.save(folder / "icon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64), (128, 128), (256, 256)])
    source.resize((1024, 1024), Image.Resampling.LANCZOS).save(folder / "icon.icns")

    composer = folder / "icon.icon" / "Assets" / "icon.png"
    if composer.exists():
        source.resize((1024, 1024), Image.Resampling.LANCZOS).save(composer)

renderer = desktop / "src" / "renderer" / "warmcode-icon.png"
source.resize((96, 96), Image.Resampling.LANCZOS).save(renderer)

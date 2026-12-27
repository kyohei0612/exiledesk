"""extract-icons.mjs の続き: .dds を PNG に直し、見本 (jeweller_greater.png) と同じ大きさにそろえて書き出す。

使い方: python -I icons-to-png.py <dds の置き場> <出す先> <大きさの見本の png>
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image


def main() -> None:
    src, dst, ref = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
    size = Image.open(ref).size
    for dds in sorted(src.glob("*.dds")):
        im = Image.open(dds).convert("RGBA")
        box = im.getbbox()  # 周りの透明な余白を切ってから、見本の大きさの真ん中に収める
        if box:
            im = im.crop(box)
        im.thumbnail(size, Image.LANCZOS)
        out = Image.new("RGBA", size, (0, 0, 0, 0))
        out.paste(im, ((size[0] - im.width) // 2, (size[1] - im.height) // 2), im)
        path = dst / f"{dds.stem}.png"
        out.save(path)
        print(f"{path} {Image.open(dds).size} -> {size}", file=sys.stderr)


if __name__ == "__main__":
    main()

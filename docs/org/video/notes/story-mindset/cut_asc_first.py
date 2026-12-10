"""birefnet の切り抜きから、離れた小さな塊 (背景の剣など) を落として置き場へ。黒と白の地の見本も."""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy import ndimage

IN = Path(r"C:/Users/kyohei/AppData/Local/Temp/claude/s/360188931526/scratchpad/asc/out_birefnet-general")
OUT = Path(r"C:/Users/kyohei/ExileDesk/video/output/story_mindset-thumb-asc")
NAMES = ["Assassin", "Infiltrator", "Knight", "Master-at-Arms"]
ims = []
for n in NAMES:
    im = Image.open(IN / f"{n}.png").convert("RGBA")
    a = np.array(im.getchannel("A"))
    lab, k = ndimage.label(a > 40)
    sizes = ndimage.sum(np.ones_like(a), lab, range(1, k + 1))
    keep = {i + 1 for i, s in enumerate(sizes) if s >= sizes.max() * 0.15}  # 一番大きい塊の 15% 未満は落とす
    mask = np.isin(lab, list(keep))
    mask = ndimage.binary_dilation(mask, iterations=3)  # 縁のぼかしは残す
    a2 = np.where(mask, a, 0).astype(np.uint8)
    im.putalpha(Image.fromarray(a2))
    im = im.crop(im.getbbox())
    im.save(OUT / f"{n}.png")
    ims.append(im)
    print(n, im.size, "塊", k, "残す", len(keep))
cell = 600
sh = Image.new("RGB", (cell * 4, cell * 2))
for i, im in enumerate(ims):
    t = im.copy()
    t.thumbnail((cell - 20, cell - 20))
    for row, bg in enumerate(((0, 0, 0), (255, 255, 255))):
        c = Image.new("RGBA", (cell, cell), (*bg, 255))
        c.alpha_composite(t, ((cell - t.width) // 2, (cell - t.height) // 2))
        sh.paste(c.convert("RGB"), (i * cell, row * cell))
sh.save(OUT / "sheet.jpg", quality=90)

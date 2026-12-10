"""仕上げ: アサシン = bria-rmbg (煙の裾が残る)、ナイト = birefnet-general + 刃の所を元の絵から足す、ほか 2 つ = birefnet-general.
離れた小さな塊は落とす。置き場へ書き出して黒と白の地の見本も."""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from rembg import new_session, remove
from scipy import ndimage

SRC = Path(r"C:/Users/kyohei/ExileDesk/video/output/story_mindset-thumb-asc/src")
OUT = Path(r"C:/Users/kyohei/ExileDesk/video/output/story_mindset-thumb-asc")
PLAN = {"Assassin": "bria-rmbg", "Infiltrator": "birefnet-general", "Knight": "birefnet-general", "Master-at-Arms": "birefnet-general"}
# ナイトの掲げた剣の刃 (元の絵 1084x610 の座標、柄の上から右上の切っ先まで)
KNIGHT_BLADE = [(486, 116), (600, 64), (700, 18), (724, 8), (732, 20), (700, 41), (600, 91), (516, 150)]

sessions: dict[str, object] = {}
ims = []
for n, model in PLAN.items():
    s = sessions.setdefault(model, new_session(model))
    src = Image.open(SRC / f"art-{n}.jpg").convert("RGB")
    im = remove(src, session=s).convert("RGBA")
    a = np.array(im.getchannel("A"))
    if n == "Knight":
        m = Image.new("L", src.size, 0)
        ImageDraw.Draw(m).polygon(KNIGHT_BLADE, fill=255)
        m = np.array(m.filter(ImageFilter.GaussianBlur(1.2)))
        a = np.maximum(a, m)
        rgb = np.array(im)[..., :3]
        rgb = np.where(m[..., None] > 0, np.array(src), rgb)  # 刃の所は元の絵の色
        im = Image.fromarray(np.dstack([rgb, a]).astype(np.uint8), "RGBA")
    lab, k = ndimage.label(a > 40)
    sizes = ndimage.sum(np.ones_like(a), lab, range(1, k + 1))
    keep = [i + 1 for i, sz in enumerate(sizes) if sz >= sizes.max() * 0.15]
    mask = ndimage.binary_dilation(np.isin(lab, keep), iterations=3)
    im.putalpha(Image.fromarray(np.where(mask, a, 0).astype(np.uint8)))
    im = im.crop(im.getbbox())
    im.save(OUT / f"{n}.png")
    ims.append(im)
    print(n, model, im.size, flush=True)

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

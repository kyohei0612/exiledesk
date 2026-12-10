"""4 枚のアセンダンシーの扉絵からキャラだけを切り抜く (rembg)。型ごとに out_<型>/ へ、黒と白の地の見本も."""
import sys
from pathlib import Path

from PIL import Image
from rembg import new_session, remove

SRC = Path(r"C:/Users/kyohei/ExileDesk/video/output/story_mindset-thumb-asc/src")
OUT = Path(r"C:/Users/kyohei/AppData/Local/Temp/claude/s/360188931526/scratchpad/asc")
NAMES = ["Assassin", "Knight"]  # 2 回目: 刃と煙の裾を残せる型を探す


def sheet(ims: list[Image.Image], path: Path) -> None:
    cell = 520
    sh = Image.new("RGB", (cell * 4, cell * 2))
    for i, im in enumerate(ims):
        t = im.copy()
        t.thumbnail((cell, cell))
        for row, bg in enumerate(((0, 0, 0), (255, 255, 255))):
            c = Image.new("RGBA", (cell, cell), (*bg, 255))
            c.alpha_composite(t, ((cell - t.width) // 2, (cell - t.height) // 2))
            sh.paste(c.convert("RGB"), (i * cell, row * cell))
    sh.save(path, quality=90)


for model in sys.argv[1:]:
    s = new_session(model)
    d = OUT / f"out_{model}"
    d.mkdir(exist_ok=True)
    ims = []
    for n in NAMES:
        im = remove(Image.open(SRC / f"art-{n}.jpg").convert("RGB"), session=s)
        im = im.crop(im.getbbox())
        im.save(d / f"{n}.png")
        ims.append(im)
        print(model, n, im.size, flush=True)
    sheet(ims, OUT / f"sheet_{model}.jpg")

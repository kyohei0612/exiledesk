# ruff: noqa: E501
"""サムネの背景の作り直し: story_mindset (オーナーが字を入れた版の背景が平らで字が浮く、12-10).

字の配置はオーナーの版に合わせる (1920x1080、めたんは左、字は右上の 2 行と下の 2 行)。字は描かない。
公式の絵 (アセンダンシーの切り抜きなど) は使わない (決まり 11)。職の影は自作のシルエット。
  1 濃い地: 紺から紫の集中線 + 火の粉 (1b は濃い赤から茶)
  2 = 1 + 下 2 行の後ろの半透明の帯
  3 = 2 + 右の空きに職の影 (剣・弓・杖・斧・盾・槍) を扇に並べる
決まり: 案 2 (オーナー 12-10「２でやってみようかな」、字はオーナーが入れる)

    python -I scripts/thumbs/story_mindset_bg2.py
→ output/story_mindset-thumb-bg2/<案>.jpg (字なし) と <案>_guide.jpg (オーナーの字の位置を点線で)
"""

from __future__ import annotations

import math
import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from defence_mechanics import fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402

OUT = ROOT / "output" / "story_mindset-thumb-bg2"
FONT = Path.home() / "AppData/Local/Microsoft/Windows/Fonts/NotoSansJP-Black.ttf"
W, H = 1920, 1080
FOCUS = (500, 570)  # 集中線の中心 (めたんの胸のあたり、オーナーの版と同じ)
TEXT_TOP = (560, 60, 1900, 425)  # 右上の 2 行
TEXT_BOT = (15, 675, 1905, 1075)  # 下の 2 行
RGB = tuple[int, int, int]


def grad(top: RGB, bottom: RGB) -> Image.Image:
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=(*(int(a + (b - a) * t) for a, b in zip(top, bottom)), 255))
    return im


def radial(im: Image.Image, c: tuple[int, int], r: int, color: RGB, alpha: int) -> None:
    layer = Image.new("RGBA", im.size)
    ImageDraw.Draw(layer).ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(*color, alpha))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(r // 2)))


def burst(im: Image.Image, color: RGB, alpha: int) -> None:
    rng = random.Random(2)
    layer = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(layer)
    n = 46
    for i in range(n):
        a = 2 * math.pi * i / n + rng.uniform(-0.05, 0.05)
        w = rng.uniform(0.012, 0.03)
        r0, r1 = rng.uniform(240, 480), 2600
        cx, cy = FOCUS
        d.polygon([(cx + r0 * math.cos(a), cy + r0 * math.sin(a)),
                   (cx + r1 * math.cos(a - w), cy + r1 * math.sin(a - w)),
                   (cx + r1 * math.cos(a + w), cy + r1 * math.sin(a + w))], fill=(*color, alpha))
    im.alpha_composite(layer)


def sparks(im: Image.Image, n: int) -> None:
    rng = random.Random(1)
    layer = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(layer)
    for _ in range(n):
        x, y = rng.uniform(700, W), rng.uniform(40, H)
        s = rng.uniform(2, 7)
        d.ellipse((x - s, y - s, x + s, y + s), fill=(255, rng.randint(120, 200), 40, rng.randint(80, 200)))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(1)))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(8)))


def vignette(im: Image.Image, strength: int) -> None:
    mask = Image.new("L", im.size, strength)
    ImageDraw.Draw(mask).ellipse((-300, -240, W + 300, H + 240), fill=0)
    dark = Image.new("RGBA", im.size, (0, 0, 0, 255))
    dark.putalpha(mask.filter(ImageFilter.GaussianBlur(180)))
    im.alpha_composite(dark)


def frame(im: Image.Image) -> None:
    d = ImageDraw.Draw(im)
    for i, c in enumerate(((200, 30, 30), (255, 255, 255), (200, 30, 30))):  # 注意の縁 (オーナーの版と同じ)
        d.rectangle((i * 12, i * 12, W - 1 - i * 12, H - 1 - i * 12), outline=(*c, 255), width=12)


def band(im: Image.Image) -> None:
    """下 2 行の後ろの半透明の帯 (上の端はぼかす)."""
    layer = Image.new("RGBA", im.size)
    ImageDraw.Draw(layer).rectangle((0, TEXT_BOT[1] + 10, W, H), fill=(0, 0, 0, 150))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(14)))


# ---- 職の影 (自作のシルエット、縦向きで描いて回す) ----
def _w_sword(d: ImageDraw.ImageDraw, c: RGB) -> None:
    d.polygon([(130, 20), (150, 60), (150, 470), (110, 470), (110, 60)], fill=c)
    d.rectangle((50, 470, 210, 500), fill=c)
    d.rectangle((115, 500, 145, 600), fill=c)
    d.ellipse((105, 595, 155, 645), fill=c)


def _w_bow(d: ImageDraw.ImageDraw, c: RGB) -> None:
    d.arc((-60, 20, 200, 640), -80, 80, fill=c, width=26)
    d.line([(150, 50), (150, 610)], fill=c, width=5)
    d.rectangle((168, 290, 205, 370), fill=c)


def _w_staff(d: ImageDraw.ImageDraw, c: RGB) -> None:
    d.rectangle((118, 130, 142, 650), fill=c)
    d.ellipse((75, 30, 185, 140), fill=c)
    d.polygon([(130, 0), (165, 50), (130, 40), (95, 50)], fill=c)


def _w_axe(d: ImageDraw.ImageDraw, c: RGB) -> None:
    d.rectangle((118, 60, 142, 650), fill=c)
    d.chord((-10, 40, 150, 300), 90, 270, fill=c)
    d.polygon([(140, 120), (190, 90), (190, 200), (140, 180)], fill=c)


def _w_shield(d: ImageDraw.ImageDraw, c: RGB) -> None:
    d.polygon([(20, 150), (130, 100), (240, 150), (230, 380), (130, 520), (30, 380)], fill=c)


def _w_spear(d: ImageDraw.ImageDraw, c: RGB) -> None:
    d.rectangle((120, 140, 140, 660), fill=c)
    d.polygon([(130, 0), (175, 150), (130, 130), (85, 150)], fill=c)


WEAPONS = [(_w_shield, 1180, 590, -12), (_w_sword, 1310, 590, -26), (_w_bow, 1450, 560, -10),
           (_w_staff, 1580, 570, 6), (_w_axe, 1700, 590, 20), (_w_spear, 1800, 620, 32)]


def weapons(im: Image.Image, color: RGB, rim: RGB) -> None:
    """右の空き (右上の字と下の字の間) に職の影を扇に並べる。字の後ろへ少しかかってもよい薄さ."""
    layer = Image.new("RGBA", im.size)
    for fn, x, y, rot in WEAPONS:
        w = Image.new("RGBA", (260, 660))
        fn(ImageDraw.Draw(w), color)
        w = w.rotate(-rot, expand=True, resample=Image.Resampling.BICUBIC)
        w = w.resize((int(w.width * 0.72), int(w.height * 0.72)), Image.Resampling.LANCZOS)
        layer.alpha_composite(w, (x - w.width // 2, y - w.height // 2))
    a = layer.getchannel("A")
    edge = Image.new("RGBA", im.size, (*rim, 0))
    edge.putalpha(a.filter(ImageFilter.GaussianBlur(10)).point(lambda v: min(255, v * 2)))
    im.alpha_composite(edge)
    layer.putalpha(a.point(lambda v: v * 210 // 255))
    im.alpha_composite(layer)


def metan(im: Image.Image) -> None:
    """めたん (指差す・左右を返す)。オーナーの版 (1280 の土台の 1.5 倍) と同じ置き場."""
    c = fit(bust(metan_point(), 0.78), 840, 1050).transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    c = glow(c, (255, 255, 255), 13)
    im.alpha_composite(c, (60 - 52, H + 15 - c.height + 52))


def guide(im: Image.Image) -> Image.Image:
    g = im.copy()
    d = ImageDraw.Draw(g)
    f = ImageFont.truetype(str(FONT), 30)
    for (x0, y0, x1, y1), name in ((TEXT_TOP, "右上の 2 行"), (TEXT_BOT, "下の 2 行")):
        for x in range(x0, x1, 40):
            for y in (y0, y1):
                d.line([(x, y), (min(x + 26, x1), y)], fill=(255, 255, 255, 240), width=5)
        for y in range(y0, y1, 40):
            for x in (x0, x1):
                d.line([(x, y), (x, min(y + 26, y1))], fill=(255, 255, 255, 240), width=5)
        tw = d.textlength(name, font=f)
        d.rectangle((x0 + 10, y0 + 10, x0 + 30 + tw, y0 + 58), fill=(0, 0, 0, 180))
        d.text((x0 + 20, y0 + 12), name, font=f, fill=(255, 255, 255, 255))
    return g


def base(top: RGB, bottom: RGB, glow_c: RGB, line: RGB) -> Image.Image:
    im = grad(top, bottom)
    radial(im, FOCUS, 420, glow_c, 120)
    burst(im, line, 46)
    sparks(im, 70)
    vignette(im, 150)
    return im


NAVY = ((16, 18, 52), (58, 22, 70), (110, 70, 200), (170, 160, 255))
BROWN = ((70, 12, 12), (48, 24, 10), (220, 90, 30), (255, 170, 110))


def cands() -> dict[str, Image.Image]:
    out: dict[str, Image.Image] = {}
    for key, pal in (("1_koi", NAVY), ("1b_koi_aka", BROWN)):
        im = base(*pal)
        metan(im)
        frame(im)
        out[key] = im
    im = base(*NAVY)
    band(im)
    metan(im)
    frame(im)
    out["2_obi"] = im
    im = base(*NAVY)
    weapons(im, (8, 6, 22), (150, 120, 255))
    band(im)
    metan(im)
    frame(im)
    out["3_shoku"] = im
    return out


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGB", (W, H))
    for i, (name, im) in enumerate(cands().items()):
        im.convert("RGB").save(OUT / f"{name}.jpg", quality=92)
        g = guide(im).convert("RGB")
        g.save(OUT / f"{name}_guide.jpg", quality=92)
        sheet.paste(g.resize((W // 2, H // 2), Image.Resampling.LANCZOS), ((i % 2) * W // 2, (i // 2) * H // 2))
        print("ok", name, flush=True)
    sheet.save(OUT / "sheet.jpg", quality=90)


if __name__ == "__main__":
    main()

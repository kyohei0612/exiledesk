# ruff: noqa: E501
"""サムネの候補 4 案 (字の無い土台): story_mindset「1.0 から始める人へ ストーリーで燃え尽きないための心構え」.

解説系の型 (アイコンの列) はこの回に合わないので型の外 (ブラック 12-10)。字はオーナーが入れるので描かない。
字の置き場は点線の枠 (案内の版だけ) で示す。実ゲーム画面・公式の素材は使わない。2 人の立ち絵は可。
  A 挫折: 暗い夜に燃えかすの火の粉、頭を抱えたずんだもん。左に大見出し
  B 注意: 黄と赤の集中線、指差すめたん (得意げ)。指の先に大見出し
  C 道: ストーリー (灰の道) → エンドゲーム (金の門)。手前にずんだもん、門にめたん
  D 札: 明るい地に色の札 3 枚 (1.0・初心者・復帰勢 を入れる所)、右に 2 人

    python -I scripts/thumbs/story_mindset_cands.py
→ output/story_mindset-thumb-cands/<案>.jpg (案内の枠つき) と <案>_plain.jpg (枠なし)、並べた sheet.jpg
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

from defence_mechanics import H, W, fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point, zundamon_hold  # noqa: E402

from poe2tube.render.tachie import render_tachie  # noqa: E402

OUT = ROOT / "output" / "story_mindset-thumb-cands"
FONT = Path.home() / "AppData/Local/Microsoft/Windows/Fonts/NotoSansJP-Black.ttf"
Box = tuple[int, int, int, int]


# ---- 部品 ----
def grad(top: tuple[int, int, int], bottom: tuple[int, int, int]) -> Image.Image:
    im = Image.new("RGBA", (W, H))
    d = ImageDraw.Draw(im)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(int(a + (b - a) * t) for a, b in zip(top, bottom)) + (255,))
    return im


def radial(im: Image.Image, c: tuple[int, int], r: int, color: tuple[int, int, int], alpha: int) -> None:
    layer = Image.new("RGBA", im.size)
    ImageDraw.Draw(layer).ellipse((c[0] - r, c[1] - r, c[0] + r, c[1] + r), fill=(*color, alpha))
    im.alpha_composite(layer.filter(ImageFilter.GaussianBlur(r // 2)))


def burst(im: Image.Image, c: tuple[int, int], color: tuple[int, int, int], n: int, alpha: int, seed: int) -> None:
    """集中線 (c から外へ細い三角)."""
    rng = random.Random(seed)
    layer = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(layer)
    for i in range(n):
        a = 2 * math.pi * i / n + rng.uniform(-0.05, 0.05)
        w = rng.uniform(0.012, 0.03)
        r0, r1 = rng.uniform(160, 320), 1600
        pts = [(c[0] + r0 * math.cos(a), c[1] + r0 * math.sin(a)),
               (c[0] + r1 * math.cos(a - w), c[1] + r1 * math.sin(a - w)),
               (c[0] + r1 * math.cos(a + w), c[1] + r1 * math.sin(a + w))]
        d.polygon(pts, fill=(*color, alpha))
    im.alpha_composite(layer)


def vignette(im: Image.Image, strength: int) -> None:
    mask = Image.new("L", im.size, strength)
    ImageDraw.Draw(mask).ellipse((-200, -160, W + 200, H + 160), fill=0)
    dark = Image.new("RGBA", im.size, (0, 0, 0, 255))
    dark.putalpha(mask.filter(ImageFilter.GaussianBlur(120)))
    im.alpha_composite(dark)


def put(im: Image.Image, ch: Image.Image, max_w: int, max_h: int, x: int, bottom: int,
        edge: tuple[int, int, int] = (255, 255, 255), r: int = 7, flip: bool = False) -> None:
    """立ち絵を白い縁つきで置く (x は左の端、bottom は下の端)."""
    c = fit(ch, max_w, max_h)
    if flip:
        c = c.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
    c = glow(c, edge, r)
    im.alpha_composite(c, (x - r * 2, bottom - c.height + r * 2))


def pill(im: Image.Image, box: Box, fill: tuple[int, int, int], edge: tuple[int, int, int] = (255, 255, 255)) -> None:
    """色の札 (字は入れない)。影と白い縁."""
    sh = Image.new("RGBA", im.size)
    x0, y0, x1, y1 = box
    rad = (y1 - y0) // 2
    ImageDraw.Draw(sh).rounded_rectangle((x0 + 6, y0 + 8, x1 + 6, y1 + 8), rad, fill=(0, 0, 0, 110))
    im.alpha_composite(sh.filter(ImageFilter.GaussianBlur(6)))
    ImageDraw.Draw(im).rounded_rectangle(box, rad, fill=(*fill, 255), outline=(*edge, 255), width=6)


def slot(im: Image.Image, box: Box, name: str, color: tuple[int, int, int] = (255, 255, 255)) -> None:
    """字の置き場の案内 (点線の枠と小さな名前)。_plain の版には描かない."""
    d = ImageDraw.Draw(im)
    x0, y0, x1, y1 = box
    dash, gap = 18, 10
    for x in range(x0, x1, dash + gap):
        for y in (y0, y1):
            d.line([(x, y), (min(x + dash, x1), y)], fill=(*color, 230), width=4)
    for y in range(y0, y1, dash + gap):
        for x in (x0, x1):
            d.line([(x, y), (x, min(y + dash, y1))], fill=(*color, 230), width=4)
    f = ImageFont.truetype(str(FONT), 22)
    tw = d.textlength(name, font=f)
    d.rectangle((x0 + 8, y0 + 8, x0 + 20 + tw, y0 + 42), fill=(0, 0, 0, 170))
    d.text((x0 + 14, y0 + 10), name, font=f, fill=(*color, 255))


# ---- 案 ----
def cand_a() -> tuple[Image.Image, list[tuple[Box, str]]]:
    """挫折: 夜の暗い青紫に火の粉、頭を抱えたずんだもん (涙・汗)."""
    im = grad((18, 16, 44), (54, 24, 52))
    radial(im, (980, 700), 420, (255, 110, 30), 120)  # 足もとに残り火
    rng = random.Random(1)
    sparks = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(sparks)
    for _ in range(140):
        x, y = rng.gauss(960, 260), rng.uniform(80, 720)
        s = rng.uniform(2, 7) * (y / 720 + 0.3)
        d.ellipse((x - s, y - s, x + s, y + s), fill=(255, rng.randint(120, 200), 40, rng.randint(90, 230)))
    im.alpha_composite(sparks.filter(ImageFilter.GaussianBlur(1)))
    im.alpha_composite(sparks.filter(ImageFilter.GaussianBlur(6)))
    vignette(im, 170)
    put(im, bust(zundamon_hold(), 0.78), 600, 760, 720, H + 20, (255, 170, 90), 10)
    return im, [((40, 40, 560, 130), "小さな札 (1.0・初心者・復帰勢)"),
                ((40, 160, 720, 600), "大見出し (2〜3 行)")]


def cand_b() -> tuple[Image.Image, list[tuple[Box, str]]]:
    """注意: 黄から橙の集中線、赤い縁。指差すめたん (得意げ)。指の先が大見出し."""
    im = grad((255, 226, 90), (255, 150, 40))
    burst(im, (330, 380), (255, 255, 240), 46, 120, 2)
    radial(im, (330, 380), 260, (255, 255, 230), 150)
    d = ImageDraw.Draw(im)
    for i, c in enumerate(((200, 30, 30), (255, 255, 255), (200, 30, 30))):  # 注意の縁 (赤・白・赤)
        d.rectangle((i * 8, i * 8, W - 1 - i * 8, H - 1 - i * 8), outline=(*c, 255), width=8)
    mp = metan_point()
    put(im, bust(mp, 0.78), 560, 700, 40, H + 10, (255, 255, 255), 9, flip=True)  # 指を右 (見出し) へ
    return im, [((640, 40, 1236, 140), "小さな札 (1.0・初心者・復帰勢)"),
                ((560, 170, 1236, 640), "大見出し (2〜3 行)")]


def _bez(p0: tuple[float, float], p1: tuple[float, float], p2: tuple[float, float], t: float) -> tuple[float, float]:
    u = 1 - t
    return (u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1])


def cand_c() -> tuple[Image.Image, list[tuple[Box, str]]]:
    """道: 手前の灰の道 (ストーリー = 前座) が奥の金の門 (エンドゲーム = 本番) へ。"""
    im = grad((70, 110, 190), (250, 190, 140))  # 夕方の空
    d = ImageDraw.Draw(im)
    hz = 390
    d.rectangle((0, hz, W, H), fill=(70, 120, 70, 255))  # 野
    for i in range(6):  # 奥の丘
        y = hz + i * 12
        d.ellipse((-200 + i * 260, y - 40, 260 + i * 260, y + 60), fill=(60 + i * 3, 110 - i * 2, 70, 255))
    gate = (1020, 300)
    radial(im, gate, 300, (255, 230, 140), 230)
    burst(im, gate, (255, 240, 180), 36, 60, 3)
    d = ImageDraw.Draw(im)
    # 門 (黒い影の城門): 塔 2 本とアーチ
    gx, gy = gate
    for tx in (gx - 120, gx + 70):
        d.rectangle((tx, gy - 140, tx + 50, gy + 110), fill=(40, 30, 50, 255))
        for k in range(3):
            d.rectangle((tx + k * 20 - 4, gy - 160, tx + k * 20 + 10, gy - 140), fill=(40, 30, 50, 255))
    d.rectangle((gx - 70, gy - 70, gx + 70, gy + 110), fill=(40, 30, 50, 255))
    d.chord((gx - 50, gy - 30, gx + 50, gy + 70), 180, 360, fill=(255, 240, 170, 255))
    d.rectangle((gx - 50, gy + 20, gx + 50, gy + 110), fill=(255, 240, 170, 255))
    # 道: 手前 (左下・広い・灰) → 奥 (門・狭い・金)
    p0, p1, p2 = (330.0, 760.0), (560.0, 420.0), (float(gx), float(gy + 110))
    n = 60
    for i in range(n):
        t0, t1 = i / n, (i + 1) / n
        a, b = _bez(p0, p1, p2, t0), _bez(p0, p1, p2, t1)
        w0, w1 = 300 * (1 - t0) + 70 * t0, 300 * (1 - t1) + 70 * t1
        k = min(1.0, max(0.0, (t0 - 0.45) / 0.4))  # 半ばから金へ
        col = tuple(int(g + (y - g) * k) for g, y in zip((130, 128, 135), (240, 200, 90)))
        d.polygon([(a[0] - w0 / 2, a[1]), (a[0] + w0 / 2, a[1]), (b[0] + w1 / 2, b[1]), (b[0] - w1 / 2, b[1])], fill=(*col, 255))
    for i in range(1, 9):  # 道の敷石の目地
        t = i / 10
        a = _bez(p0, p1, p2, t)
        w = 300 * (1 - t) + 70 * t
        d.line([(a[0] - w / 2, a[1]), (a[0] + w / 2, a[1])], fill=(90, 85, 95, 200), width=max(2, int(6 * (1 - t))))
    put(im, render_tachie("zundamon", "happy", 1, 1400), 300, 440, 40, H + 10)  # type: ignore[arg-type]
    put(im, render_tachie("metan", "proud", 1, 1400), 170, 250, 1140, 470)  # type: ignore[arg-type]
    return im, [((40, 30, 760, 230), "大見出し"),
                ((360, 560, 680, 640), "道の札 (ストーリー = 前座)"),
                ((800, 470, 1130, 550), "門の札 (エンドゲーム = 本番)"),
                ((860, 30, 1240, 110), "小さな札 (1.0)")]


def cand_d() -> tuple[Image.Image, list[tuple[Box, str]]]:
    """札: 明るい地に斜めの縞、色の札 3 枚 (1.0・初心者・復帰勢)。右に 2 人."""
    im = grad((255, 248, 230), (255, 228, 200))
    d = ImageDraw.Draw(im)
    for x in range(-H, W, 60):  # 薄い斜めの縞
        d.polygon([(x, H), (x + 28, H), (x + 28 + H, 0), (x + H, 0)], fill=(255, 210, 160, 110))
    radial(im, (1000, 420), 360, (255, 255, 255), 200)
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W, 18), fill=(120, 70, 40, 255))
    d.rectangle((0, H - 18, W, H), fill=(120, 70, 40, 255))
    tags: list[tuple[Box, tuple[int, int, int], str]] = [
        ((50, 300, 660, 392), (214, 150, 20), "札 1 (1.0 から始める人へ)"),
        ((50, 418, 560, 510), (30, 150, 70), "札 2 (初心者)"),
        ((50, 536, 560, 628), (40, 110, 210), "札 3 (復帰勢)"),
    ]
    for box, col, _ in tags:
        pill(im, box, col)
    put(im, render_tachie("metan", "normal", 0, 1400), 330, 640, 700, H + 30, flip=True)  # type: ignore[arg-type]
    put(im, render_tachie("zundamon", "happy", 1, 1400), 330, 600, 930, H + 30)  # type: ignore[arg-type]
    return im, [((50, 40, 700, 270), "大見出し"), *[(b, n) for b, _, n in tags]]


CANDS = {"a_zasetsu": cand_a, "b_chuui": cand_b, "c_michi": cand_c, "d_fuda": cand_d}


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    sheet = Image.new("RGB", (W, H), (0, 0, 0))
    for i, (name, fn) in enumerate(CANDS.items()):
        im, slots = fn()
        im.filter(ImageFilter.SHARPEN).convert("RGB").save(OUT / f"{name}_plain.jpg", quality=92)
        for box, label in slots:
            slot(im, box, label)
        rgb = im.filter(ImageFilter.SHARPEN).convert("RGB")
        rgb.save(OUT / f"{name}.jpg", quality=92)
        sheet.paste(rgb.resize((W // 2, H // 2), Image.Resampling.LANCZOS), ((i % 2) * W // 2, (i // 2) * H // 2))
        print("ok", name, flush=True)
    sheet.save(OUT / "sheet.jpg", quality=90)


if __name__ == "__main__":
    main()

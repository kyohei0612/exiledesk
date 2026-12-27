"""サムネ 1 案 — 寝る前にコネるだけの簡単クラフト入門編 (12-27)。

README 6 の解説系の型 = scripts/thumbs/end_craft_materials_2_panels.py の列 (大きいアイコン + 色の帯の名前 + びっしりの解説文)
の COLUMNS をこの回に替え、真ん中に大きなずんだもん、下に大きく「寝る前にコネるだけ」。scripts/thumbs の台本は書き換えず、読み込んで使う。
アイコンは元の大きさ (108px、video/assets/icons_hd/、extract-icons.mjs --hd) から (ブラック 12-27「64px を引き伸ばさず」)。
キャラ = ずんだもんが原石を抱えて眠そうに笑う (ブラック 12-27、オーナーに見せて決める)。言葉は台本 (script-all.md) とジンのデータの名前。

使い方: video/.venv/Scripts/python.exe -I thumb.py   → video/output/gem_money_thumb_a.jpg
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

VIDEO = Path(__file__).resolve().parents[5] / "video"
sys.path.insert(0, str(VIDEO / "src"))
sys.path.insert(0, str(VIDEO / "scripts" / "thumbs"))

import end_craft_materials_2_panels as P  # noqa: E402
from defence_mechanics import H, W, fit  # noqa: E402
from end_craft_materials_2 import glow  # noqa: E402
from psd_tools import PSDImage  # noqa: E402

from poe2tube.render.tachie import ZUNDAMON, _apply  # noqa: E402

# (アイコンのキー, 帯の名前, 解説文, 帯の色)。[..] は赤。手順の 5 つの順 (章 2)
P.COLUMNS = [
    ("gem_uncut_skill", "原石", "[安い原石]で作る", (40, 140, 200)),
    ("gemcutter", "プリズム", "[4 個]で品質[20%]", (60, 160, 90)),
    ("jeweller_perfect", "宝飾職人", "[5 ソケット]にする", (170, 110, 40)),
    ("vaal", "ヴァール", "[20 回]コネる", (180, 40, 50)),
    ("crystallised_corruption", "結晶", "[4 回に 1 回]で完成", (120, 50, 170)),
]
P.OVERFLOW = 0.92  # 隣の列にはみ出さない
P.DESC_FONT = 44  # 5 列なので 4 列の時 (50) より小さく。題字にかからない 2 行まで
TITLE = "寝る前にコネるだけ"
OUT = VIDEO / "output" / "gem_money_thumb_a.jpg"

# 眠そうに笑う: 細めの目・ほほえみ・下がった眉・枝豆も眠そうに垂れる・ほっぺ赤め。腕は口元 (原石を胸に抱える形は絵を重ねて作る)
SLEEPY = [("!右腕", "*口元"), ("!左腕", "*口元"), ("!顔色", "*ほっぺ赤め"), ("!枝豆", "*枝豆萎え"),
          ("!眉", "*困り眉"), ("!目", "*なごみ目"), ("!口", "*ほほえみ")]


def zundamon_sleepy() -> Image.Image:
    cache = VIDEO / "cache" / "thumb" / "zundamon_sleepy.png"
    if cache.exists():
        return Image.open(cache).convert("RGBA")
    psd = PSDImage.open(ZUNDAMON.psd)
    _apply(psd, SLEEPY)
    im = psd.composite(force=True).convert("RGBA")
    im = im.crop(im.getbbox())
    cache.parent.mkdir(parents=True, exist_ok=True)
    im.save(cache)
    return im


def title(canvas: Image.Image) -> None:
    """下に大きな題字 (白・太い黒の縁、少し黄色の光)。幅いっぱいに収める"""
    d = ImageDraw.Draw(canvas)
    size = 150
    while d.textlength(TITLE, font=P.font(size)) > W - 60:
        size -= 4
    band = Image.new("RGBA", (W, 200), (0, 0, 0, 0))
    bd = ImageDraw.Draw(band)
    bd.text((W // 2, 100), TITLE, font=P.font(size), fill=(255, 225, 80), anchor="mm", stroke_width=16, stroke_fill=(255, 225, 80))
    band = band.filter(ImageFilter.GaussianBlur(14))
    canvas.alpha_composite(band, (0, H - 210))
    d.text((W // 2, H - 110), TITLE, font=P.font(size), fill="white", anchor="mm", stroke_width=12, stroke_fill=(20, 10, 10))


def main() -> None:
    rng = random.Random(20261227)
    canvas = P.panels(rng, W)
    z = fit(zundamon_sleepy(), 560, 700)
    z = z.crop((0, 0, z.width, int(z.height * 0.62)))  # 胸から上
    z = glow(z, (255, 255, 255), 7)
    zx, zy = (W - z.width) // 2, H - z.height + 10
    canvas.alpha_composite(z, (zx, zy))
    gem = glow(Image.open(VIDEO / "assets" / "icons_hd" / "gem_uncut_skill.png").convert("RGBA").resize((216, 216), Image.LANCZOS), (190, 230, 255), 18)
    canvas.alpha_composite(gem, (W // 2 - gem.width // 2, H - 330))  # 胸に抱えた原石 (108px の 2 倍まで)
    d = ImageDraw.Draw(canvas)  # 眠そうな Zzz
    for i, (dx, dy, s) in enumerate([(120, 70, 40), (165, 35, 52), (215, -10, 64)]):
        d.text((W // 2 + dx, zy + dy), "z" if i < 2 else "Z", font=P.font(s), fill=(200, 230, 255), anchor="mm", stroke_width=5, stroke_fill=(20, 20, 40))
    title(canvas)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.filter(ImageFilter.SHARPEN).convert("RGB").save(OUT, quality=92)
    print(OUT, file=sys.stderr)


if __name__ == "__main__":
    main()

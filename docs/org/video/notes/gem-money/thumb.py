"""サムネ 1 案 — 寝る前にコネるだけの簡単クラフト入門編 (12-27)。

README 6 の解説系の型 = scripts/thumbs/end_craft_materials_2_panels.py の列 (大きいアイコン + 色の帯の名前 + びっしりの解説文)
の COLUMNS をこの回に替え、真ん中に大きなずんだもん、下に大きく「寝る前にコネるだけ」。scripts/thumbs の台本は書き換えず、読み込んで使う。
アイコンは元の大きさ (108px、video/assets/icons_hd/、extract-icons.mjs --hd) から (ブラック 12-27「64px を引き伸ばさず」)。
キャラ = ずんだもんが原石を抱えて眠そうに笑う (ブラック 12-27、オーナーに見せて決める)。言葉は台本 (script-all.md) とジンのデータの名前。

使い方: video/.venv/Scripts/python.exe -I thumb.py [a|b]   → video/output/gem_money_thumb_<a|b>.jpg (と幅 320px の _320.jpg)
A = 5 列 + 真ん中にずんだもん。B = 4 列 (結晶なし) を左、右にずんだもん、字が 1 つも隠れない (ブラック 12-27)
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


COLUMNS_B = P.COLUMNS[:4]  # B: 結晶の列は外す (4 回に 1 回は品質 23% の後だけの率、ブラック 12-27)
COLUMNS_B[2] = ("jeweller_perfect", "宝飾職人", "[5ソケット]に", (170, 110, 40))


def zzz(d: ImageDraw.ImageDraw, x: int, y: int) -> None:
    """眠そうな Zzz (x, y = いちばん小さい z)"""
    for i, (dx, dy, s) in enumerate([(0, 0, 40), (45, -35, 52), (95, -80, 64)]):
        d.text((x + dx, y + dy), "z" if i < 2 else "Z", font=P.font(s), fill=(200, 230, 255), anchor="mm", stroke_width=5, stroke_fill=(20, 20, 40))


def gem_art(size: int) -> Image.Image:
    im = Image.open(VIDEO / "assets" / "icons_hd" / "gem_uncut_skill.png").convert("RGBA").resize((size, size), Image.LANCZOS)
    return glow(im, (190, 230, 255), 18)


def variant_a() -> Image.Image:
    """A: 5 列を全幅、真ん中にずんだもん (宝飾職人の帯が隠れる)"""
    canvas = P.panels(random.Random(20261227), W)
    z = fit(zundamon_sleepy(), 560, 700)
    z = z.crop((0, 0, z.width, int(z.height * 0.62)))  # 胸から上
    z = glow(z, (255, 255, 255), 7)
    zy = H - z.height + 10
    canvas.alpha_composite(z, ((W - z.width) // 2, zy))
    gem = gem_art(216)
    canvas.alpha_composite(gem, (W // 2 - gem.width // 2, H - 330))  # 胸に抱えた原石 (108px の 2 倍まで)
    zzz(ImageDraw.Draw(canvas), W // 2 + 120, zy + 70)
    title(canvas)
    return canvas


def variant_b() -> Image.Image:
    """B: 4 列 (結晶なし) を左に寄せ、右にずんだもん。帯・説明・題字・顔・原石が重ならない"""
    P.COLUMNS = COLUMNS_B
    P.DESC_FONT, P.OVERFLOW = 40, 1.0  # 「5ソケットに」「20回コネる」を 1 行に
    left = 940  # 4 列 × 235
    canvas = P.panels(random.Random(20261227), left)
    top_of_title = H - 175  # 題字の上の端のあたり
    z = fit(zundamon_sleepy(), W - left - 10, 1000)
    z = z.crop((0, 0, z.width, int(z.height * 0.5)))  # 胸から上 (原石を抱える所まで)
    z = glow(z, (255, 255, 255), 7)
    zx, zy = left + (W - left - z.width) // 2, top_of_title - z.height - 6
    canvas.alpha_composite(z, (zx, zy))
    gem = gem_art(150)
    canvas.alpha_composite(gem, (zx + z.width // 2 - gem.width // 2, top_of_title - gem.height - 4))
    zzz(ImageDraw.Draw(canvas), zx + z.width - 170, zy + 70)
    title(canvas)
    return canvas


def main() -> None:
    which = sys.argv[1] if len(sys.argv) > 1 else "a"
    canvas = {"a": variant_a, "b": variant_b}[which]()
    out = OUT.with_name(f"gem_money_thumb_{which}.jpg")
    out.parent.mkdir(parents=True, exist_ok=True)
    canvas.filter(ImageFilter.SHARPEN).convert("RGB").save(out, quality=92)
    small = OUT.with_name(f"gem_money_thumb_{which}_320.jpg")  # 縮めた時の見え方 (幅 320px)
    canvas.convert("RGB").resize((320, 180), Image.LANCZOS).save(small, quality=92)
    print(out, small, file=sys.stderr)


if __name__ == "__main__":
    main()

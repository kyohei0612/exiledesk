"""サムネ (12-28) — 寝る前にコネるだけの簡単クラフト入門編。真ん中にめたん。

オーナー 12-28 (ブラック 274 経由)「サムネはいつものテイストであの背景は画像と文章で覆って真ん中にメタンの奴」。
いつもの形 = README 6 (scripts/thumbs/end_craft_materials_2_panels.py の variant g・patch_683_craft.py)。
scripts/thumbs は書き換えず読み込んで使う。前の案 thumb.py (a・b、ずんだもん) はそのまま残す。

- 背景は端から端まで列 (大きいアイコン + 色の帯の名前 + びっしりの解説文)。暗い空きを残さない。
- めたん (683 と同じ絵 metan_point) は真ん中の列の上に置き、左右の 4 列の帯の名前はめたんに掛からない。
  真ん中の列 (コラプトの結晶) は帯がめたんに隠れ、アイコンだけ頭の上にのぞく。
- 大きい字は上と下。下が主役「寝る前にコネるだけ」。稼げると言い切る言葉は入れない。
- 列の文は台本 script-all.md と同じ事だけ (42 神・40 回)。品名はジンのデータ src/i18n/currency-hover-ja.json。

使い方: video/.venv/Scripts/python.exe -I thumb_metan.py  → video/output/gem_money_thumb.jpg (と幅 320px の _320.jpg)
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
from defence_mechanics import H, W, background, fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402

# (アイコン, 帯の名前, 解説文, 帯の色, 幅)。[..] は赤。左 2 列 → 真ん中 (めたんの後ろ) → 右 2 列
SIDE, MID = 225, 380
COLUMNS = [
    ("gem_uncut_skill", "原石", "スキルジェムの原石 [安い低レベル]の原石でジェムを作る 当たりだけ[レベル 20]の原石で仕上げ", (40, 140, 200), SIDE),
    ("gemcutter", "プリズム", "宝石細工師のプリズム [4 個]で品質を[20%]まで上げる 品質 20% のジェムにする", (60, 160, 90), SIDE),
    ("crystallised_corruption", "結晶", "コラプトの結晶を品質 23% に打つ 完成品は レベル 21 で品質 23%", (120, 50, 170), MID),
    ("jeweller_perfect", "宝飾職人", "宝飾職人のオーブ 完全 で[5 ソケット]に サポートジェムをはめるのに必要", (170, 110, 40), SIDE),
    ("vaal", "ヴァール", "ヴァールオーブでコラプト [42 神]で[40 回] 当たりはレベル +1 と品質 23%", (180, 40, 50), SIDE),
]
P.DESC_FONT, P.OVERFLOW = 42, 1.0  # 隣の列にはみ出さない

TOP = "簡単ジェムクラフト入門"
SUB = "予算42神で40回"
TITLE = "寝る前にコネるだけ"
OUT = VIDEO / "output" / "gem_money_thumb.jpg"


def panels(rng: random.Random) -> Image.Image:
    canvas = background(rng)
    x = 0
    for i, (key, name, desc, color, w) in enumerate(COLUMNS):
        canvas.alpha_composite(P.column(key, name, desc, color, w, rng), (x, 0))
        if i:
            ImageDraw.Draw(canvas).line([(x, 0), (x, H)], fill="white", width=4)
        x += w
    assert x == W, x
    return canvas


def big_text(canvas: Image.Image, text: str, cy: int, max_w: int, size: int,
             fill: tuple[tuple[int, int, int], tuple[int, int, int]], inner: tuple[int, int, int],
             cx: int | None = None, outer: tuple[int, int, int] = (255, 255, 255)) -> tuple[int, int, int, int]:
    """683 の題字の形: 上下に色が変わる字 + 色の縁 + 白い外の縁。返り値は字の箱."""
    f = P.font(size)
    d = ImageDraw.Draw(canvas)
    while d.textlength(text, font=f) > max_w:
        size -= 2
        f = P.font(size)
    cx = W // 2 if cx is None else cx
    s_in, s_out = max(4, size // 14), max(7, size // 8)
    layer = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ld = ImageDraw.Draw(layer)
    ld.text((cx, cy), text, font=f, anchor="mm", fill=outer, stroke_width=s_out, stroke_fill=outer)
    ld.text((cx, cy), text, font=f, anchor="mm", fill=inner, stroke_width=s_in, stroke_fill=inner)
    shadow = layer.copy().filter(ImageFilter.GaussianBlur(6))
    canvas.alpha_composite(Image.merge("RGBA", (*[Image.new("L", (W, H), 0)] * 3, shadow.getchannel("A").point(lambda v: v * 0.7))))
    canvas.alpha_composite(layer)
    mask = Image.new("L", (W, H), 0)
    ImageDraw.Draw(mask).text((cx, cy), text, font=f, anchor="mm", fill=255)
    box = mask.getbbox()
    assert box
    grad = Image.new("RGBA", (W, H))
    gd = ImageDraw.Draw(grad)
    (r0, g0, b0), (r1, g1, b1) = fill
    for y in range(box[1], box[3] + 1):
        t = (y - box[1]) / max(1, box[3] - box[1])
        gd.line([(0, y), (W, y)], fill=(int(r0 + (r1 - r0) * t), int(g0 + (g1 - g0) * t), int(b0 + (b1 - b0) * t), 255))
    canvas.paste(grad, (0, 0), mask)
    return box


def thumb() -> Image.Image:
    canvas = panels(random.Random(20261228))
    m = fit(bust(metan_point(), 0.6), MID, 470)
    m = glow(m, (255, 255, 255), 7)
    mx = SIDE * 2 + (MID - m.width) // 2
    canvas.alpha_composite(m, (mx, H - m.height + 30))
    big_text(canvas, TOP, 66, W - 40, 120, ((255, 235, 60), (255, 140, 0)), (90, 40, 10))
    big_text(canvas, SUB, 522, SIDE * 2 - 10, 72, ((255, 200, 60), (255, 120, 0)), (60, 25, 5), cx=SIDE)
    big_text(canvas, TITLE, 640, W - 40, 150, ((255, 255, 255), (255, 255, 255)), (220, 20, 30))
    return canvas


def main() -> None:
    canvas = thumb()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    canvas.filter(ImageFilter.SHARPEN).convert("RGB").save(OUT, quality=92)
    small = OUT.with_name("gem_money_thumb_320.jpg")  # 縮めた時の見え方 (幅 320px)
    canvas.convert("RGB").resize((320, 180), Image.LANCZOS).save(small, quality=92)
    print(OUT, small, file=sys.stderr)


if __name__ == "__main__":
    main()

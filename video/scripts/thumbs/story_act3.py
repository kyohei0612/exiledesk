# ruff: noqa: E501
"""ストーリー解説 アクト 3「ウトザール」のサムネの 3 案 (オーナー 12-17「案を作って」、ブラック 272 経由).

アクト 2 の v2 (story_act2_v2.py) と同じ形。絵は動画の中で使っている物だけ
(ボスの絵 video-act3/bosses/act3_*・肖像 png/・場面の絵 video-act3/)。ボスの絵には必ず名前の札を付ける。
  G 時をこえる: 宮廷魔術師ドリヤニ (肖像) を大きく + 「二千年前へ 時をこえる！？」
  H なぜ戦う: アクト 2 で決まった F の形。ドリヤニ (ボスの絵) + めたん + 「ボスはなぜ戦う？」
  I 神殿の大祭司: ケツーリ (ボスの絵) + 「沈んだ都の神殿に、時の門！？」
見比べ (sheet.jpg) には YouTube の一覧の大きさ (320x180) の小さい版も並べる。ffmpeg は使わない (Pillow だけ)。

    python -I scripts/thumbs/story_act3.py
→ output/story_act3-thumb/<案>.jpg・<案>_plain.png・sheet.jpg
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))

from end_craft_materials_2 import bust, metan_point  # noqa: E402
from story_act2 import (  # noqa: E402
    GOLD,
    GREEN,
    NPC,
    RED,
    ROOT,
    WHITE,
    H,
    W,
    chip,
    frame,
    put,
    text,
)
from story_act2_v2 import FONT, label  # noqa: E402

OUT = ROOT / "output/story_act3-thumb"
BLUE = (127, 178, 255)


def scene3(name: str, dark: float = 0.35) -> Image.Image:
    im = Image.open(NPC / f"video-act3/{name}.jpg").convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    return ImageEnhance.Brightness(im).enhance(dark).convert("RGBA")


def boss3(name: str, h: int, feather: int = 50, crop: tuple[float, float, float, float] = (0, 0, 1, 1)) -> Image.Image:
    """ボスの絵 (video-act3/bosses/) を切って高さ h に。明るくし、縁をぼかして地に溶かす。"""
    im = Image.open(NPC / f"video-act3/bosses/{name}").convert("RGB")
    x0, y0, x1, y1 = crop
    im = im.crop((int(im.width * x0), int(im.height * y0), int(im.width * x1), int(im.height * y1)))
    im = ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.6)).enhance(1.25).convert("RGBA")
    im = im.resize((int(im.width * h / im.height), h), Image.Resampling.LANCZOS)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((feather, feather // 2, im.width - feather, im.height - feather // 2), radius=feather, fill=255)
    im.putalpha(m.filter(ImageFilter.GaussianBlur(feather // 2)))
    return im


def portrait3(key: str, h: int) -> Image.Image:
    """透過の肖像 (png/) を高さ h に。"""
    im = Image.open(NPC / f"png/{key}.png").convert("RGBA")
    im = im.crop(im.getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.Resampling.LANCZOS)


def cand_g(plain: bool = False) -> Image.Image:
    im = scene3("act3sacrifice", 0.4)
    p = portrait3("poe2_act_4_doryanihelmet", 640)
    im.alpha_composite(p, (1000 - p.width // 2, 20))
    if not plain:
        label(im, "宮廷魔術師ドリヤニ", 1000, 620, 40)
        text(im, "二千年前へ", 330, 110, 100, WHITE, max_w=600)
        text(im, "時をこえる！？", 330, 240, 96, RED, max_w=600)
        chip(im, "中学生でも分かる", 120, 410, 40, GREEN)
        text(im, "アクト3", 330, 480, 80, GOLD, max_w=600)
        text(im, "ストーリー解説！", 330, 580, 70, GREEN, max_w=600)
    frame(im)
    return im


def cand_h(plain: bool = False) -> Image.Image:
    im = scene3("act3sacrifice", 0.32)
    b = boss3("act3_Doryani.jpg", 720, 40, (0.3, 0.15, 0.95, 0.85))
    im.alpha_composite(b, (900 - b.width // 2, 0))
    if not plain:
        label(im, "宮廷魔術師ドリヤニ", 900, 620, 40)
        put(im, bust(metan_point(), 0.45), 260, 340, 150, 735, halo=WHITE)
        text(im, "ボスは", 300, 60, 100, WHITE, max_w=560)
        text(im, "なぜ戦う？", 300, 180, 100, RED, max_w=560)
        text(im, "アクト3", 330, 330, 80, GOLD, max_w=520)
        text(im, "ストーリー解説！", 400, 430, 62, GREEN, max_w=520)
    frame(im)
    return im


def cand_i(plain: bool = False) -> Image.Image:
    im = scene3("act3forestexpedition", 0.35)
    b = boss3("act3_Ketzuli.jpg", 720, 50, (0.05, 0.0, 0.95, 1.0))
    im.alpha_composite(b, (950 - b.width // 2, 0))
    if not plain:
        label(im, "太陽の大祭司ケツーリ", 950, 620, 40)
        text(im, "沈んだ都の神殿に", 330, 90, 76, WHITE, max_w=600)
        text(im, "時の門！？", 330, 200, 110, RED, max_w=600)
        chip(im, "中学生でも分かる", 120, 400, 40, GREEN)
        text(im, "アクト3", 330, 470, 80, GOLD, max_w=600)
        text(im, "ボスごとに解説！", 330, 570, 68, BLUE, max_w=600)
    frame(im)
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    makers = {"g_toki": cand_g, "h_naze": cand_h, "i_ketzuli": cand_i}
    ims = {k: f() for k, f in makers.items()}
    for k, f in makers.items():
        ims[k].convert("RGB").save(OUT / f"{k}.jpg", quality=92)
        f(plain=True).save(OUT / f"{k}_plain.png")
    from PIL import ImageFont  # noqa: PLC0415

    font = ImageFont.truetype(str(FONT), 30)
    sheet = Image.new("RGB", (W // 2 * 3 + 20, H // 2 + 60 + 180 + 60), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    names = ["G 時をこえる", "H なぜ戦う (アクト 2 の F の形)", "I 神殿の大祭司"]
    for i, im in enumerate(ims.values()):
        x = i * (W // 2 + 10)
        sheet.paste(im.convert("RGB").resize((W // 2, H // 2), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), names[i], font=font, fill=GOLD)
        sheet.paste(im.convert("RGB").resize((320, 180), Image.Resampling.LANCZOS), (x, H // 2 + 110))
    d.text((10, H // 2 + 66), "下 = YouTube の一覧の大きさ (320x180)", font=font, fill=(200, 200, 200))
    sheet.save(OUT / "sheet.jpg", quality=88)


if __name__ == "__main__":
    main()

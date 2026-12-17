# ruff: noqa: E501
"""ストーリー解説 アクト 4「ナーマカヌイ」のサムネの 3 案 (オーナー 12-18「アクト３の最終調整にしたがって同じようなルールで」、ブラック経由).

アクト 3 (story_act3.py) と同じ形。絵は動画の中で使っている物だけ
(ボスの絵 video-act4/bosses/act4_*・肖像 png/・場面の絵 video-act4/)。ボスの絵には必ず名前の札を付ける。
アクト 1〜3 とも仕上げはオーナーの絵なので、ここは案と字の無い地 (<案>_plain.png) まで。決めはオーナー (オーナー待ち)。
  J 裏切り: 一等航海士カヌ (肖像) + 「船の仲間が裏切り者！？」(ショートのつかみと同じ)
  K なぜ戦う: アクト 2・3 の H の形。族長タヴァカイ (ボスの絵) + めたん + 「ボスはなぜ戦う？」
  L 封印: フレイヤを名乗る女 (肖像) + 「助けた女は偽者！？」
見比べ (sheet.jpg) には YouTube の一覧の大きさ (320x180) の小さい版も並べる。ffmpeg は使わない (Pillow だけ)。

    python -I scripts/thumbs/story_act4.py
→ output/story_act4-thumb/<案>.jpg・<案>_plain.png・sheet.jpg
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))

from end_craft_materials_2 import bust, metan_point  # noqa: E402
from story_act2 import GOLD, GREEN, NPC, RED, ROOT, WHITE, H, W, chip, frame, put, text  # noqa: E402
from story_act2_v2 import FONT, label  # noqa: E402

OUT = ROOT / "output/story_act4-thumb"
BLUE = (127, 178, 255)


def scene4(name: str, dark: float = 0.35) -> Image.Image:
    im = Image.open(NPC / f"video-act4/{name}.jpg").convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    return ImageEnhance.Brightness(im).enhance(dark).convert("RGBA")


def boss4(name: str, h: int, feather: int = 50, crop: tuple[float, float, float, float] = (0, 0, 1, 1)) -> Image.Image:
    """ボスの絵 (video-act4/bosses/) を切って高さ h に。明るくし、縁をぼかして地に溶かす。"""
    im = Image.open(NPC / f"video-act4/bosses/{name}").convert("RGB")
    x0, y0, x1, y1 = crop
    im = im.crop((int(im.width * x0), int(im.height * y0), int(im.width * x1), int(im.height * y1)))
    im = ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.5)).enhance(1.2).convert("RGBA")
    im = im.resize((int(im.width * h / im.height), h), Image.Resampling.LANCZOS)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((feather, feather // 2, im.width - feather, im.height - feather // 2), radius=feather, fill=255)
    im.putalpha(m.filter(ImageFilter.GaussianBlur(feather // 2)))
    return im


def portrait4(key: str, h: int) -> Image.Image:
    """透過の肖像 (png/) を高さ h に。"""
    im = Image.open(NPC / f"png/{key}.png").convert("RGBA")
    im = im.crop(im.getbbox())
    return im.resize((int(im.width * h / im.height), h), Image.Resampling.LANCZOS)


def cand_j(plain: bool = False) -> Image.Image:
    im = scene4("act4sailing", 0.38)
    p = portrait4("poe2_act_4_kanufirstmate", 640)
    im.alpha_composite(p, (1000 - p.width // 2, 20))
    if not plain:
        label(im, "一等航海士カヌ", 1000, 620, 40)
        text(im, "船の仲間が", 330, 110, 96, WHITE, max_w=600)
        text(im, "裏切り者！？", 330, 240, 100, RED, max_w=600)
        chip(im, "中学生でも分かる", 120, 410, 40, GREEN)
        text(im, "アクト4", 330, 480, 80, GOLD, max_w=600)
        text(im, "ストーリー解説！", 330, 580, 70, GREEN, max_w=600)
    frame(im)
    return im


def cand_k(plain: bool = False) -> Image.Image:
    im = scene4("karuiloadingscreen", 0.32)
    b = boss4("act4_TavakaiConsumed.jpg", 720, 40)
    im.alpha_composite(b, (900 - b.width // 2, 0))
    if not plain:
        label(im, "族長タヴァカイ", 900, 620, 40)
        put(im, bust(metan_point(), 0.45), 260, 340, 150, 735, halo=WHITE)
        text(im, "ボスは", 300, 60, 100, WHITE, max_w=560)
        text(im, "なぜ戦う？", 300, 180, 100, RED, max_w=560)
        text(im, "アクト4", 330, 330, 80, GOLD, max_w=520)
        text(im, "ストーリー解説！", 400, 430, 62, GREEN, max_w=520)
    frame(im)
    return im


def cand_l(plain: bool = False) -> Image.Image:
    im = scene4("act4deadshipsisland", 0.38)
    p = portrait4("poe2_act_4_lily_rose_mum", 640)
    im.alpha_composite(p, (1000 - p.width // 2, 20))
    if not plain:
        label(im, "フレイヤ・ハートリン？", 1000, 620, 40)
        text(im, "助けた女は", 330, 100, 90, WHITE, max_w=600)
        text(im, "偽者！？", 330, 220, 120, RED, max_w=600)
        chip(im, "中学生でも分かる", 120, 400, 40, GREEN)
        text(im, "アクト4", 330, 470, 80, GOLD, max_w=600)
        text(im, "ボスごとに解説！", 330, 570, 68, BLUE, max_w=600)
    frame(im)
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    makers = {"j_uragiri": cand_j, "k_naze": cand_k, "l_fuuin": cand_l}
    ims = {k: f() for k, f in makers.items()}
    for k, f in makers.items():
        ims[k].convert("RGB").save(OUT / f"{k}.jpg", quality=92)
        f(plain=True).save(OUT / f"{k}_plain.png")
    from PIL import ImageFont  # noqa: PLC0415

    font = ImageFont.truetype(str(FONT), 30)
    sheet = Image.new("RGB", (W // 2 * 3 + 20, H // 2 + 60 + 180 + 60), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    names = ["J 裏切り (ショートと同じ)", "K なぜ戦う (アクト 3 の H の形)", "L 封印の女"]
    for i, im in enumerate(ims.values()):
        x = i * (W // 2 + 10)
        sheet.paste(im.convert("RGB").resize((W // 2, H // 2), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), names[i], font=font, fill=GOLD)
        sheet.paste(im.convert("RGB").resize((320, 180), Image.Resampling.LANCZOS), (x, H // 2 + 110))
    d.text((10, H // 2 + 66), "下 = YouTube の一覧の大きさ (320x180)", font=font, fill=(200, 200, 200))
    sheet.save(OUT / "sheet.jpg", quality=88)


if __name__ == "__main__":
    main()

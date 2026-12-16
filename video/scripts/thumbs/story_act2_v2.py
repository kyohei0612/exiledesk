# ruff: noqa: E501
"""サムネの新しい 3 案 (v2、オーナー 12-16「サムネはもっといい案ほしいな　ジャマンラがいいあと使うところ」).

主役は王ジャマンラ。絵は動画の中で使っている物だけ (ボスの絵 bosses/act2_Jamanra_*・場面の絵 video-act2/)。
前の B はアサラの顔に「よみがえった王を倒せ」と書いて、アサラが王に見えた → 王の絵には必ず「王ジャマンラ」の札を付け、ほかの人の顔は出さない。
  D よみがえった王: 復活した王を大きく + 「死んだ王がよみがえった！？」
  E 王の変身: 復活した王 → 化け物の王 (前と後) + 「王が化け物に！？」
  F なぜ戦う: 化け物の王を大きく + 「王はなぜ戦うのか？」(v2 で足したボスごとの解説に合わせた)
見比べ (sheet.jpg) には、YouTube の一覧の大きさ (320x180) の小さい版も並べる。

    python -I scripts/thumbs/story_act2_v2.py
→ output/story_act2-thumb/v2/<案>.jpg・<案>_plain.png・sheet.jpg
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))

from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402
from story_act2 import (  # noqa: E402
    GOLD,
    GREEN,
    NPC,
    RED,
    ROOT,
    WHITE,
    H,
    W,
    burst,
    chip,
    frame,
    put,
    scene,
    text,
)

OUT = ROOT / "output/story_act2-thumb/v2"
FONT = Path.home() / "AppData/Local/Microsoft/Windows/Fonts/MPLUSRounded1c-Black.ttf"


def boss(name: str, h: int, feather: int = 60, crop: tuple[float, float, float, float] = (0, 0, 1, 1)) -> Image.Image:
    """ボスの絵を切り (crop = 幅と高さの割合)、高さ h に拡大して明るくし、縁をぼかして地に溶かす。"""
    im = Image.open(NPC / f"bosses/{name}").convert("RGB")
    x0, y0, x1, y1 = crop
    im = im.crop((int(im.width * x0), int(im.height * y0), int(im.width * x1), int(im.height * y1)))
    im = ImageEnhance.Contrast(ImageEnhance.Brightness(im).enhance(1.7)).enhance(1.25).convert("RGBA")
    im = im.resize((int(im.width * h / im.height), h), Image.Resampling.LANCZOS)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).rounded_rectangle((feather, feather // 2, im.width - feather, im.height - feather // 2), radius=feather, fill=255)
    im.putalpha(m.filter(ImageFilter.GaussianBlur(feather // 2)))
    return im


def label(im: Image.Image, s: str, cx: int, y: int, size: int = 44) -> None:
    """絵の下の名前の札 (誰の絵かを取り違えないように)。"""
    from PIL import ImageFont  # noqa: PLC0415

    f = ImageFont.truetype(str(FONT), size)
    d = ImageDraw.Draw(im)
    tw = d.textlength(s, font=f)
    d.rounded_rectangle((cx - tw / 2 - 22, y, cx + tw / 2 + 22, y + size + 22), radius=14, fill=(30, 8, 8), outline=GOLD, width=4)
    d.text((cx - tw / 2, y + 6), s, font=f, fill=GOLD)


RISEN = (0.15, 0.12, 0.95, 1.0)  # 復活した王の体のまわり
ABOM_UP = (0.0, 0.0, 1.0, 0.62)  # 化け物の王の上半身


def cand_d(plain: bool = False) -> Image.Image:
    im = scene("marakethloadingscreen", 0.35)
    burst(im, (900, 380), (230, 160, 50), 70)
    b = boss("act2_Jamanra_Risen.jpg", 700, 50, RISEN)
    im.alpha_composite(b, (930 - b.width // 2, 20))
    label(im, "王ジャマンラ", 930, 620)
    if not plain:
        text(im, "死んだ王が", 330, 120, 100, WHITE, max_w=600)
        text(im, "よみがえった！？", 330, 250, 100, RED, max_w=600)
        chip(im, "中学生でも分かる", 120, 420, 40, GREEN)
        text(im, "アクト2", 330, 490, 80, GOLD, max_w=600)
        text(im, "ストーリー解説！", 330, 590, 70, GREEN, max_w=600)
    frame(im)
    return im


def cand_e(plain: bool = False) -> Image.Image:
    im = scene("act2dreadnaught", 0.3)
    burst(im, (900, 400), (220, 40, 40), 60)
    a = boss("act2_Jamanra_Risen.jpg", 520, 40, RISEN)
    b = boss("act2_Jamanra_Abom.png", 560, 50, ABOM_UP)
    im.alpha_composite(a, (330 - a.width // 2, 150))
    im.alpha_composite(b, (930 - b.width // 2, 130))
    d = ImageDraw.Draw(im)
    d.polygon([(560, 330), (640, 400), (560, 470)], fill=RED, outline=WHITE, width=6)
    d.rectangle((500, 375, 563, 425), fill=RED)
    label(im, "よみがえった王", 330, 610, 40)
    label(im, "化け物の王", 930, 610, 40)
    if not plain:
        text(im, "王が化け物に！？", 640, 14, 116, RED, max_w=1180)
        chip(im, "アクト2 ストーリー解説", 760, 150, 38, GREEN)
    frame(im)
    return im


def metan_f() -> Image.Image:
    """F のめたん (白い縁つき、元の大きさの透過 PNG)。"""
    m = glow(bust(metan_point(), 0.45), WHITE, 14)
    return m.crop(m.getbbox())


def cand_f(plain: bool = False) -> Image.Image:
    """F に決まった (オーナー 12-16)。後ろの赤い集中線は外す (オーナー「集中線の赤はいらない」)。
    plain = 字の無い版 (地とジャマンラだけ。名前の札・めたんも無し、枠は残す)。"""
    im = scene("act2dreadnaught", 0.32)
    b = boss("act2_Jamanra_Abom.png", 720, 50, ABOM_UP)
    im.alpha_composite(b, (900 - b.width // 2, 0))
    if not plain:
        label(im, "王ジャマンラ", 900, 620)
        put(im, bust(metan_point(), 0.45), 260, 340, 150, 735, halo=WHITE)
        text(im, "王は", 300, 60, 100, WHITE, max_w=560)
        text(im, "なぜ戦う？", 300, 180, 100, RED, max_w=560)
        text(im, "アクト2", 330, 330, 80, GOLD, max_w=520)
        text(im, "ストーリー解説！", 400, 430, 62, GREEN, max_w=520)
    frame(im)
    return im


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    makers = {"d_yomigaeri": cand_d, "e_henshin": cand_e, "f_naze": cand_f}
    ims = {k: f() for k, f in makers.items()}
    for k, f in makers.items():
        ims[k].convert("RGB").save(OUT / f"{k}.jpg", quality=92)
        f(plain=True).save(OUT / f"{k}_plain.png")
    # 見比べ: 上の段に 3 案 (640x360)、下の段に一覧の大きさ (320x180) の 3 案と案の名前
    from PIL import ImageFont  # noqa: PLC0415

    f = ImageFont.truetype(str(FONT), 30)
    sheet = Image.new("RGB", (W // 2 * 3 + 20, H // 2 + 60 + 180 + 60), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    names = ["D よみがえった王", "E 王の変身", "F なぜ戦う"]
    for i, im in enumerate(ims.values()):
        x = i * (W // 2 + 10)
        sheet.paste(im.convert("RGB").resize((W // 2, H // 2), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), names[i], font=f, fill=GOLD)
        sheet.paste(im.convert("RGB").resize((320, 180), Image.Resampling.LANCZOS), (x, H // 2 + 110))
    d.text((10, H // 2 + 66), "下 = YouTube の一覧の大きさ (320x180)", font=f, fill=(200, 200, 200))
    sheet.save(OUT / "sheet.jpg", quality=88)
    # 決まった F の渡し物 (オーナー 12-16「また文字なしメタン透過くれそれぞれ」)
    ims["f_naze"].convert("RGB").save(OUT / "f_final.jpg", quality=95)
    metan_f().save(OUT / "f_metan.png")


if __name__ == "__main__":
    main()

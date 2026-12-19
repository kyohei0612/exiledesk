# ruff: noqa: E501
"""ストーリー解説 アクト 5 のサムネ: アクト 4 のオーナーの絵 (output/story_act4-thumb/owner_final.jpg) の形でそろえた 3 案.

オーナー 12-19「前回俺が作った感じのやつで作ってみて」(ブラック経由)。
形: 1920x1080・赤い太枠。上 1 行 = 青グラデの語 + 赤グラデの続き。左半分 = めたん (口を開けた顔)。
右半分 = 話の芯の人 (暗い地)・横に縦書きの青い名前・下に伏せ字の青い札 (「実は○○の…↑」)。
下 2 段 = 白字に赤縁の中くらいの字 + いちばん大きな赤グラデの字。
  P 濡れ衣: 兄イノセンス (推し。アクト 5 の芯 = 兄が弟に罪を着せて神様になった)
  Q 救世主: ルメリウス (ボスの絵) + 剪定の儀式
  R 貶められし者: シン (アクト 1 のフードの神様)
字は台本 (docs/org/video/notes/story-act5/script-ch*.md) と食い違わない物だけ。

    python -I scripts/thumbs/story_act5_owner.py
→ output/story_act5-thumb/<案>.jpg・sheet_owner.jpg
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))

from poe2tube.render.tachie import render_tachie  # noqa: E402

W, H = 1920, 1080
NPC = ROOT.parent / "data-cache/npc-portraits"
OUT = ROOT / "output/story_act5-thumb"
FONT = Path.home() / "AppData/Local/Microsoft/Windows/Fonts/MPLUSRounded1c-Black.ttf"
RED_G = ((255, 40, 40), (120, 0, 0))
BLUE_G = ((60, 90, 255), (10, 10, 120))
WHITE = (255, 255, 255)
BLACK = (0, 0, 0)
FRAME = (225, 30, 30)
SKY = (70, 190, 255)


def font(size: int) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONT), size)


def grad_text(im: Image.Image, s: str, x: int, y: int, size: int, grad: tuple | None, white_w: int = 10, black_w: int = 22, solid: tuple | None = None,
              inner: tuple = WHITE, outer: tuple = BLACK) -> int:
    """縦グラデ (または solid の色) の字に inner の縁 (白)、その外に outer の太い縁 (黒)。返り値 = 右の端の x。"""
    f = font(size)
    d = ImageDraw.Draw(im)
    tw = int(d.textlength(s, font=f))
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).text((x, y), s, font=f, fill=255)
    # 縁は stroke_width で描くと字の中の小さなすき間 (獣・解・貶の中) が抜けて点々に見えるので、
    # 字の形を太らせた形 (dilate) で塗る (12-19 オーナーの見た点々の直し)
    bb0 = mask.getbbox() or (x, y, x + 1, y + 1)
    pad = black_w + 4
    box = (max(0, bb0[0] - pad), max(0, bb0[1] - pad), min(W, bb0[2] + pad), min(H, bb0[3] + pad))
    part = mask.crop(box)
    for width, color in ((black_w, outer), (white_w, inner)):
        # ぼかしてから低いしきいで切ると、丸い角で width ほど太る (MaxFilter だと角が四角くなる)
        fat = part.filter(ImageFilter.GaussianBlur(width * 0.55)).point(lambda v: 0 if v < 6 else min(255, (v - 6) * 24))
        im.paste(Image.new("RGBA", fat.size, (*color, 255)), box[:2], fat)
    if solid:
        fill = Image.new("RGBA", im.size, (*solid, 255))
    else:
        top, bot = grad
        bb = mask.getbbox() or (0, y, 1, y + size)
        g = Image.new("RGBA", (1, H))
        for yy in range(H):
            t = min(1.0, max(0.0, (yy - bb[1]) / max(1, bb[3] - bb[1])))
            g.putpixel((0, yy), tuple(int(top[i] + (bot[i] - top[i]) * t) for i in range(3)) + (255,))
        fill = g.resize(im.size)
    im.paste(fill, (0, 0), mask)
    return x + tw


def fit_size(s: str, size: int, max_w: int) -> int:
    d = ImageDraw.Draw(Image.new("L", (1, 1)))
    while d.textlength(s, font=font(size)) > max_w and size > 40:
        size -= 4
    return size


def vtext(im: Image.Image, s: str, x: int, y: int, size: int, color: tuple) -> None:
    """縦書き (1 字ずつ下へ)。青字に白縁と黒縁。"""
    d = ImageDraw.Draw(im)
    f = font(size)
    for i, ch in enumerate(s):
        cw = d.textlength(ch, font=f)
        cx = x - cw / 2
        cy = y + i * int(size * 1.02)
        if ch in "ー":
            ch = "｜"
            cx = x - d.textlength(ch, font=f) / 2
        grad_text(im, ch, int(cx), cy, size, None, white_w=5, black_w=12, solid=color)


def scene(name: str, dark: float) -> Image.Image:
    im = Image.open(NPC / f"video-act5/{name}.jpg").convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    return ImageEnhance.Brightness(im).enhance(dark).convert("RGBA")


def person(path: Path, h: int, crop: tuple[float, float, float, float] = (0, 0, 1, 1), bright: float = 1.0, feather: int = 0) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    if path.suffix == ".png":
        im = im.crop(im.getbbox())
    x0, y0, x1, y1 = crop
    im = im.crop((int(im.width * x0), int(im.height * y0), int(im.width * x1), int(im.height * y1)))
    if bright != 1.0:
        a = im.getchannel("A")
        im = ImageEnhance.Contrast(ImageEnhance.Brightness(im.convert("RGB")).enhance(bright)).enhance(1.15).convert("RGBA")
        im.putalpha(a)
    im = im.resize((int(im.width * h / im.height), h), Image.Resampling.LANCZOS)
    if feather:
        m = Image.new("L", im.size, 0)
        ImageDraw.Draw(m).rounded_rectangle((feather, feather // 2, im.width - feather, im.height + feather), radius=feather, fill=255)
        im.putalpha(Image.composite(im.getchannel("A"), Image.new("L", im.size, 0), m.filter(ImageFilter.GaussianBlur(feather // 2))))
    return im


def metan() -> Image.Image:
    im = render_tachie("metan", "surprised", 2, 2000)
    return im.crop((0, 0, im.width, int(im.height * 0.62)))


def build(bg: Image.Image, who: Image.Image, who_x: int, top: tuple[str, str], name: str, hint: str, mid: str, big: str) -> Image.Image:
    im = bg.copy()
    im.alpha_composite(who, (who_x - who.width // 2, H - who.height))
    m = metan()
    m = m.resize((int(m.width * 1050 / m.height), 1050), Image.Resampling.LANCZOS)
    im.alpha_composite(m, (450 - m.width // 2, 175))
    # 赤い太枠は字より先に描く (字は全部枠の前。オーナー 12-19「文字はちなみに全部前面ね枠の前」)
    ImageDraw.Draw(im).rectangle((0, 0, W - 1, H - 1), outline=FRAME, width=26)
    # 上 1 行
    blue, red = top
    total = fit_size(blue + red, 190, 1760)
    x = grad_text(im, blue, 56, 18, total, BLUE_G)
    grad_text(im, red, x + 24, 18, total, RED_G)
    # 縦の名前・伏せ字の札
    vtext(im, name, 1810, 210, min(74, 640 // len(name)), SKY)
    s = fit_size(hint, 62, 800)
    grad_text(im, hint, 990, 640, s, BLUE_G, white_w=6, black_w=14, solid=(20, 40, 220))
    # 下 2 段
    s = fit_size(mid, 120, 1500)
    grad_text(im, mid, 40, 745, s, None, white_w=16, black_w=16, solid=WHITE, inner=RED, outer=RED)
    s = fit_size(big, 190, 1840)
    tw = ImageDraw.Draw(im).textlength(big, font=font(s))
    grad_text(im, big, int((W - tw) / 2), 880, s, RED_G, white_w=10, black_w=20)
    return im


RED = (200, 0, 0)


def cand_p() -> Image.Image:
    who = person(NPC / "png/poe2_act_5_innocencehealthy.png", 860, bright=1.1)
    return build(scene("divinity", 0.45), who, 1400, ("濡れ衣", "と神様になった兄の秘密"), "シンの兄イノセンス", "実は○○に罪を着せた↑", "Act 5 はほろびた都オリアス！", "遂に魔獣が解き放たれる!!")


def cand_q() -> Image.Image:
    who = person(NPC / "video-act5/bosses/act5_Lumerius.jpg", 1000, crop=(0.15, 0.05, 0.85, 0.8), bright=1.8, feather=50)
    return build(scene("gatesbeast", 0.4), who, 1400, ("救世主", "を選ぶ残酷な儀式"), "儀式で選ばれたルメリウス", "実は○○の息子↑", "Act 5 は救世主をめぐる戦い！", "遂に魔獣が解き放たれる!!")


def cand_r() -> Image.Image:
    who = person(NPC / "png/poe2_act_1_hoodedone.png", 860, bright=1.2)
    return build(scene("plaza", 0.4), who, 1400, ("貶められし者", "の本当の意味"), "フードの神様シン", "実は○○の弟↑", "Act 5 で兄弟の昔が明らかに！", "遂に魔獣が解き放たれる!!")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ims = {"p_nureginu": cand_p(), "q_kyuseishu": cand_q(), "r_otoshime": cand_r()}
    for k, im in ims.items():
        im.convert("RGB").save(OUT / f"{k}.jpg", quality=92)
    sheet = Image.new("RGB", (W // 3 * 3 + 40, H // 3 + 60 + 180 + 20), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    names = ["P 濡れ衣 (推し)", "Q 救世主", "R 貶められし者"]
    for i, im in enumerate(ims.values()):
        x = i * (W // 3 + 20)
        sheet.paste(im.convert("RGB").resize((W // 3, H // 3), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), names[i], font=font(30), fill=(255, 210, 80))
        sheet.paste(im.convert("RGB").resize((320, 180), Image.Resampling.LANCZOS), (x, H // 3 + 70))
    sheet.save(OUT / "sheet_owner.jpg", quality=88)


if __name__ == "__main__":
    main()

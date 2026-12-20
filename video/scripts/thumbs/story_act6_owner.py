# ruff: noqa: E501
"""ストーリー解説 アクト 6 のサムネ: アクト 5 と同じ形 (アクト 4 のオーナーの絵の形) の 3 案.

オーナー 12-20「ほなアクト6頼むわ」(ブラック経由)。形は story_act5_owner.py と同じ (字は全部枠の前・縁は字の形を太らせて塗る)。
  P 自由だ: シン (アクト 6 の芯 = シンが最後に言う「自由だ」。命と引きかえは伏せ字)
  Q 悪夢: タヴァカイ (ボスの絵。仲間の善い願いが悪夢にゆがむ)
  R 砕けしオリアナ: オリアナ (ボスの絵。まぼろしの息子は伏せ字)
字は台本 (docs/org/video/notes/story-act6/script-ch*.md) と食い違わない物だけ。

    python -I scripts/thumbs/story_act6_owner.py
→ output/story_act6-thumb/<案>.jpg・sheet_owner.jpg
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
OUT = ROOT / "output/story_act6-thumb"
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
    im = Image.open(NPC / f"video-act6/{name}.jpg").convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    return ImageEnhance.Brightness(im).enhance(dark).convert("RGBA")


def person(path: Path, h: int, crop: tuple[float, float, float, float] = (0, 0, 1, 1), bright: float = 1.0, feather: int = 0) -> Image.Image:
    im = Image.open(path).convert("RGBA")
    if path.suffix in (".png", ".webp"):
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


def build(bg: Image.Image, who: Image.Image, who_x: int, top: tuple[str, str], name: str, hint: str, mid: str, big: str,
          text: bool = True, frame: bool = True, use_metan: bool = True) -> Image.Image:
    im = bg.copy()
    im.alpha_composite(who, (who_x - who.width // 2, H - who.height))
    if use_metan:
        m = metan()
        m = m.resize((int(m.width * 1050 / m.height), 1050), Image.Resampling.LANCZOS)
        im.alpha_composite(m, (450 - m.width // 2, 175))
    # 赤い太枠は字より先に描く (字は全部枠の前。オーナー 12-19「文字はちなみに全部前面ね枠の前」)
    if frame:
        ImageDraw.Draw(im).rectangle((0, 0, W - 1, H - 1), outline=FRAME, width=26)
    if not text:  # オーナーが自分で字を入れる素材 (12-20「サムネ候補頂戴」)
        return im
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
    # 大きな字は縁 (白 10 + 黒 20) まで含めて 1080 の中へ (12-20 ブラック「下の端で切れている」)
    s = fit_size(big, 170, 1800)
    bb = font(s).getbbox(big)
    y_big = H - 34 - 30 - bb[3]
    s2 = fit_size(mid, 110, 1500)
    grad_text(im, mid, 40, y_big + bb[1] - 32 - font(s2).getbbox(mid)[3], s2, None, white_w=16, black_w=16, solid=WHITE, inner=RED, outer=RED)
    tw = ImageDraw.Draw(im).textlength(big, font=font(s))
    grad_text(im, big, int((W - tw) / 2), y_big, s, RED_G, white_w=10, black_w=20)
    return im


RED = (200, 0, 0)


def cand_p(**kw) -> Image.Image:
    who = person(NPC / "png/poe2_act_1_hoodedone.png", 860, bright=1.2)
    return build(scene("gatesbeast", 0.4), who, 1400, ("自由だ", "シンが最後に選んだ道"), "フードの神様シン", "実は○○と引きかえに…↑", "Act 6 はキャンペーンの最後！", "遂に魔獣と決着!!", **kw)


def cand_q(**kw) -> Image.Image:
    who = person(NPC / "video-act6/bosses/act6_Tavakai_portrait.webp", 820, crop=(0.0, 0.0, 1.0, 0.85), bright=1.5)
    return build(scene("cocoon", 0.4), who, 1400, ("悪夢", "に変わった仲間の願い"), "カルイの族長タヴァカイ", "実は○○を守りたかった↑", "Act 6 は魔獣の悪夢の中へ！", "遂に魔獣と決着!!", **kw)


def cand_r(**kw) -> Image.Image:
    who = person(NPC / "video-act6/bosses/act6_Oriana_portrait.webp", 1000, crop=(0.0, 0.0, 1.0, 0.8), bright=1.5)
    return build(scene("monolith", 0.45), who, 1400, ("砕けし", "オリアナの悪夢"), "大災害を起こしたオリアナ", "実は○○のまぼろしに…↑", "Act 6 で大災害の張本人と対決！", "遂に魔獣と決着!!", **kw)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    ims = {"p_jiyu": cand_p(), "q_akumu": cand_q(), "r_oriana": cand_r()}
    for k, im in ims.items():
        im.convert("RGB").save(OUT / f"{k}.jpg", quality=92)
    sheet = Image.new("RGB", (W // 3 * 3 + 40, H // 3 + 60 + 180 + 20), (20, 20, 20))
    d = ImageDraw.Draw(sheet)
    names = ["P 自由だ (推し)", "Q 悪夢", "R 砕けしオリアナ"]
    for i, im in enumerate(ims.values()):
        x = i * (W // 3 + 20)
        sheet.paste(im.convert("RGB").resize((W // 3, H // 3), Image.Resampling.LANCZOS), (x, 50))
        d.text((x + 10, 8), names[i], font=font(30), fill=(255, 210, 80))
        sheet.paste(im.convert("RGB").resize((320, 180), Image.Resampling.LANCZOS), (x, H // 3 + 70))
    sheet.save(OUT / "sheet_owner.jpg", quality=88)


MAT = ROOT / "output/story_act6-materials"


def materials() -> None:
    """オーナーが自分でサムネを作る素材 (12-20「非公開でUPサムネ候補頂戴」)。字なし (枠あり・枠なし)・字なしめたん無し・場面の絵・めたん透過。"""
    MAT.mkdir(parents=True, exist_ok=True)
    items = []
    for k, f in [("P", cand_p), ("Q", cand_q), ("R", cand_r)]:
        for tag, kw in [("字なし_枠あり", {}), ("字なし_枠なし", {"frame": False}), ("字なし_めたん無し", {"frame": False, "use_metan": False})]:
            name = f"{k}_{tag}.jpg"
            f(text=False, **kw).convert("RGB").save(MAT / name, quality=94)
            items.append(name)
    for name, src, bright in [("場面_シンと魔獣の門.jpg", "video-act6/gatesbeast.jpg", 1.0), ("場面_繭.jpg", "video-act6/cocoon.jpg", 1.0),
                              ("場面_石碑.jpg", "video-act6/monolith.jpg", 1.0), ("場面_崩れた町.jpg", "video-act6/crumblingcity.jpg", 1.0),
                              ("場面_夜の町.jpg", "video-act6/baronandbeast.jpg", 1.0)]:
        im = Image.open(NPC / src).convert("RGB")
        r = max(W / im.width, H / im.height)
        im = im.resize((int(im.width * r), int(im.height * r)), Image.Resampling.LANCZOS)
        im = im.crop(((im.width - W) // 2, (im.height - H) // 2, (im.width - W) // 2 + W, (im.height - H) // 2 + H))
        ImageEnhance.Brightness(im).enhance(bright).save(MAT / name, quality=94)
        items.append(name)
    for name, src in [("透過_シン.png", "png/poe2_act_1_hoodedone.png"), ("透過_魔獣.png", "video-act6/bosses/act6_Beast_portrait.webp"),
                      ("透過_オリアナ.png", "video-act6/bosses/act6_Oriana_portrait.webp"), ("透過_タヴァカイ.png", "video-act6/bosses/act6_Tavakai_portrait.webp")]:
        im = Image.open(NPC / src).convert("RGBA")
        im.crop(im.getbbox()).save(MAT / name)
        items.append(name)
    metan().save(MAT / "透過_めたん.png")
    items.append("透過_めたん.png")
    # 並べた 1 枚 (透過の物は暗い灰の上に)
    cw, ch, cols = 480, 270, 4
    rows = (len(items) + cols - 1) // cols
    sheet = Image.new("RGB", (cols * (cw + 16) + 16, rows * (ch + 48) + 16), (24, 24, 24))
    d = ImageDraw.Draw(sheet)
    for i, name in enumerate(items):
        x, y = 16 + (i % cols) * (cw + 16), 16 + (i // cols) * (ch + 48)
        im = Image.open(MAT / name).convert("RGBA")
        tile = Image.new("RGBA", (cw, ch), (70, 70, 70, 255))
        im.thumbnail((cw, ch), Image.Resampling.LANCZOS)
        tile.alpha_composite(im, ((cw - im.width) // 2, (ch - im.height) // 2))
        sheet.paste(tile.convert("RGB"), (x, y + 36))
        d.text((x, y + 2), name, font=font(26), fill=(255, 210, 80))
    sheet.save(MAT / "sheet_materials.jpg", quality=88)


if __name__ == "__main__":
    main()
    if "--materials" in sys.argv:
        materials()

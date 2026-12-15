# ruff: noqa: E501
"""サムネ 3 案 (字入れまで込み、1280x720): story_act1「中学生でも分かる PoE2 ストーリー解説 アクト 1」.

型は前の心構えの回のサムネ (オーナーが字を入れた形): 赤い枠・左に立ち絵・右にゲームの絵・白縁の太い丸ゴシックの字。
ゲームの絵はクライアントの肖像 (透過 PNG) と読み込み画面 (data-cache/npc-portraits、オーナー 12-15「A」「ゲーム内とかボスとかの画像も切り抜いて使っておけ」)。
  A 誰が誰？: 困ったずんだもん + 人物の顔が並ぶ。「名前が多すぎて分からない人へ」
  B 伯爵: 鎧の伯爵を大きく + 指差すめたん。「悪い伯爵の正体は？」
  C 人物紹介: 6 人の顔に名前の札 + めたん。「誰が誰？がスッキリ」

    python -I scripts/thumbs/story_act1.py
→ output/story_act1-thumb/<案>.jpg・sheet.jpg、output/story_act1_thumb.jpg (A の写し)
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageEnhance, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT / "src"))
sys.path.insert(0, str(Path(__file__).resolve().parent))

from defence_mechanics import confused, fit  # noqa: E402
from end_craft_materials_2 import bust, glow, metan_point  # noqa: E402

W, H = 1280, 720
NPC = ROOT.parent / "data-cache/npc-portraits"
OUT = ROOT / "output/story_act1-thumb"
FONT = Path.home() / "AppData/Local/Microsoft/Windows/Fonts/MPLUSRounded1c-Black.ttf"
RED, GREEN, WHITE, DARK, GOLD = (225, 35, 35), (25, 150, 55), (255, 255, 255), (40, 10, 10), (255, 205, 60)
RGB = tuple[int, int, int]


def portrait(key: str) -> Image.Image:
    return Image.open(NPC / f"png/poe2_act_1_{key}.png").convert("RGBA")


def scene(name: str, dark: float = 0.45) -> Image.Image:
    im = Image.open(NPC / f"video-act1/{name}.jpg").convert("RGB").resize((W, H), Image.Resampling.LANCZOS)
    return ImageEnhance.Brightness(im).enhance(dark).convert("RGBA")


def burst(im: Image.Image, c: tuple[int, int], color: RGB, alpha: int) -> None:
    """集中線 (真ん中から外へ)。"""
    import math  # noqa: PLC0415

    lay = Image.new("RGBA", im.size)
    d = ImageDraw.Draw(lay)
    for i in range(36):
        a0, a1 = (i / 36) * 2 * math.pi, (i / 36 + 0.012) * 2 * math.pi
        r = 2000
        d.polygon([c, (c[0] + r * math.cos(a0), c[1] + r * math.sin(a0)), (c[0] + r * math.cos(a1), c[1] + r * math.sin(a1))], fill=(*color, alpha))
    im.alpha_composite(lay.filter(ImageFilter.GaussianBlur(2)))


def frame(im: Image.Image) -> None:
    d = ImageDraw.Draw(im)
    d.rectangle((0, 0, W - 1, H - 1), outline=RED, width=14)
    d.rectangle((14, 14, W - 15, H - 15), outline=WHITE, width=4)


def text(im: Image.Image, s: str, cx: int, y: int, size: int, fill: RGB, max_w: int = 1180, parts: list[tuple[str, RGB]] | None = None) -> int:
    """白縁 + 外の暗い縁の太い字 (真ん中そろえ)。parts で語ごとに色を変える。返り値 = 字の下の y。"""
    runs = parts or [(s, fill)]
    whole = "".join(t for t, _ in runs)
    while True:
        f = ImageFont.truetype(str(FONT), size)
        tw = ImageDraw.Draw(im).textlength(whole, font=f)
        if tw <= max_w or size <= 30:
            break
        size -= 4
    sw = max(6, size // 9)
    x = cx - tw / 2
    d = ImageDraw.Draw(im)
    for t, _c in runs:
        d.text((x, y), t, font=f, fill=DARK, stroke_width=sw + 5, stroke_fill=DARK)
        x += d.textlength(t, font=f)
    x = cx - tw / 2
    for t, c in runs:
        d.text((x, y), t, font=f, fill=c, stroke_width=sw, stroke_fill=RED if c == WHITE else WHITE)  # 白い字は赤縁
        x += d.textlength(t, font=f)
    return y + int(size * 1.25)


def put(im: Image.Image, ch: Image.Image, max_w: int, max_h: int, cx: int, bottom: int, halo: RGB | None = None) -> None:
    ch = fit(ch, max_w, max_h)
    if halo:
        ch = glow(ch, halo, 14)
    im.alpha_composite(ch, (int(cx - ch.width / 2), int(bottom - ch.height)))


def chip(im: Image.Image, s: str, x: int, y: int, size: int, bg: RGB, fg: RGB = WHITE) -> None:
    f = ImageFont.truetype(str(FONT), size)
    d = ImageDraw.Draw(im)
    tw = d.textlength(s, font=f)
    d.rounded_rectangle((x, y, x + tw + 40, y + size + 24), radius=16, fill=bg, outline=WHITE, width=4)
    d.text((x + 20, y + 8), s, font=f, fill=fg)


def faces_row(im: Image.Image, keys: list[tuple[str, str]], y: int, h: int, x0: int, x1: int, names: bool) -> None:
    n = len(keys)
    step = (x1 - x0) / n
    f = ImageFont.truetype(str(FONT), 30)
    for i, (k, nm) in enumerate(keys):
        p = fit(portrait(k), int(step * 1.05), h)
        cx = int(x0 + step * (i + 0.5))
        im.alpha_composite(glow(p, (255, 180, 80), 10), (cx - p.width // 2 - 20, y + h - p.height - 20))
        if names:
            d = ImageDraw.Draw(im)
            tw = d.textlength(nm, font=f)
            d.rounded_rectangle((cx - tw / 2 - 14, y + h - 8, cx + tw / 2 + 14, y + h + 36), radius=10, fill=(20, 14, 10), outline=GOLD, width=3)
            d.text((cx - tw / 2, y + h - 6), nm, font=f, fill=GOLD)


def cand_a() -> Image.Image:
    im = scene("act1town", 0.4)
    burst(im, (820, 330), (120, 60, 160), 55)
    for k, cx, h, b in [("rendly", 560, 300, 520), ("finn", 1150, 300, 520), ("una", 1010, 340, 540), ("hoodedone", 680, 340, 540), ("ironcount", 850, 360, 560)]:
        put(im, portrait(k), 420, h, cx, b, halo=(255, 180, 80))
    put(im, confused(), 520, 660, 230, 760, halo=WHITE)
    text(im, "名前が多すぎて", 760, 18, 92, GREEN, max_w=900)
    text(im, "誰が誰か分からない人へ", 760, 122, 74, WHITE, max_w=900, parts=[("誰が誰か", RED), ("分からない人へ", GREEN)])
    chip(im, "中学生でも分かる", 470, 470, 40, GREEN)
    text(im, "アクト1ストーリー解説！", 640, 545, 120, RED, max_w=1220)
    frame(im)
    return im


def cand_b() -> Image.Image:
    im = scene("baronandbeast", 0.42)
    burst(im, (900, 300), (200, 40, 30), 60)
    put(im, portrait("ironcountarmoured"), 820, 560, 930, 600, halo=(230, 60, 40))
    put(im, bust(metan_point(), 0.62), 420, 560, 200, 735, halo=WHITE)
    text(im, "悪い伯爵の正体は？", 760, 24, 96, RED, max_w=980)
    chip(im, "中学生でも分かる", 470, 420, 40, GREEN)
    text(im, "PoE2 アクト1", 700, 470, 84, GOLD, max_w=1000)
    text(im, "ストーリー解説！", 660, 570, 110, GREEN, max_w=1180)
    frame(im)
    return im


def cand_c() -> Image.Image:
    im = scene("village", 0.38)
    burst(im, (640, 300), (190, 140, 40), 45)
    text(im, "誰が誰？がスッキリ！", 760, 14, 100, RED, max_w=1200, parts=[("誰が誰？", RED), ("がスッキリ！", GREEN)])
    faces_row(im, [("ironcount", "伯爵"), ("hoodedone", "フードの者"), ("una", "ウーナ")], 130, 200, 330, 1250, names=True)
    faces_row(im, [("rendly", "レンリー"), ("finn", "フィン"), ("leitis", "レイティス")], 365, 200, 330, 1250, names=True)
    put(im, bust(metan_point(), 0.62), 360, 560, 170, 735, halo=WHITE)
    text(im, "アクト1ストーリー解説", 790, 600, 88, GOLD, max_w=920, parts=[("アクト1", GOLD), ("ストーリー解説", GREEN)])
    frame(im)
    return im


def b_plain() -> Image.Image:
    """B の地だけ (字・札・めたん無し。オーナー 12-15「Bで文字入れ無しでメタンもなしで」、字はオーナーが入れる)。"""
    im = scene("baronandbeast", 0.42)
    burst(im, (900, 300), (200, 40, 30), 60)
    put(im, portrait("ironcountarmoured"), 820, 560, 930, 600, halo=(230, 60, 40))
    frame(im)
    return im


def extras() -> None:
    """B の地 (PNG) と、B と同じめたん (指差し・胸から上) を元の大きさの透過 PNG で。"""
    b_plain().save(OUT / "b_hakushaku_plain.png")
    m = bust(metan_point(), 0.62)
    m.crop(m.getbbox()).save(OUT / "metan_point_bust.png")


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    if "--extras" in sys.argv:
        extras()
        return
    ims = {"a_dare": cand_a(), "b_hakushaku": cand_b(), "c_jinbutsu": cand_c()}
    for k, im in ims.items():
        im.convert("RGB").save(OUT / f"{k}.jpg", quality=92)
    sheet = Image.new("RGB", (W, H * 3 // 2 + 10), (20, 20, 20))
    for i, im in enumerate(ims.values()):
        sm = im.convert("RGB").resize((W // 2, H // 2))
        sheet.paste(sm, ((i % 2) * W // 2, (i // 2) * (H // 2 + 10)))
    sheet.save(OUT / "sheet.jpg", quality=88)
    ims["a_dare"].convert("RGB").save(ROOT / "output/story_act1_thumb.jpg", quality=92)


if __name__ == "__main__":
    main()

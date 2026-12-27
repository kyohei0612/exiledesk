"""サムネの候補 A1〜A3 (12-28) — 「売れた履歴」を貼った物。字はオーナーが入れる。

オーナー 12-28 (ブラック 274 経由)「これもよくある感じの画像として使いたいんだけどどんな奴がイイかな」→ 案 A に「A候補くれ」。
元 = video/output/gem_money-thumb/元_売れた履歴.png (263px 幅、オーナーの本物の取引) の「ショックアンドオウ 10x 神のオーブ」の 3 行。
引き伸ばすとぼやけるので、同じ色・並び・アイコンで大きく描き直す。品名・数・行数は元のまま (足さない)。
アイコンは同じジェムの絵 public/skill-art/SkillGemShockAndAwe_gem.webp (128px、縮めて使う)。色と位置は元の画像を測った値。
土台 = 背景だけ + 寝るずんだもん (原石無し) + Z (thumb_parts.py)。上 130px・下 150px は大きい字の場所なので大事な物を置かない。

    video/.venv/Scripts/python.exe -I thumb_ledger.py   → 候補_A1〜A3.png と 透過_売れた履歴_A1〜A3.png
"""

from __future__ import annotations

import math
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
import thumb_parts as T  # noqa: E402

W, H = T.W, T.H
ROOT = T.VIDEO.parent
OUT = T.OUT
FONTS = Path.home() / "AppData/Local/Microsoft/Windows/Fonts"
SAFE_TOP, SAFE_BOTTOM = 130, H - 150

# 元の画像の測り (263×33 の 1 行): 地・区切り線・アイコン・品名・数・通貨の位置と色
BG, SEP = (18, 14, 11), (48, 42, 34)
ROW_H, ROW_W = 33, 263
ICON_CX, ICON_D = 13, 25
NAME_X, NUM_X, CUR_X, TEXT_EM = 33, 157, 183, 12.0  # 品名 9 字が 33〜140 に収まる大きさ
NAME_C = ((60, 226, 160), (38, 160, 138))  # 上から下へ (品名の緑青)
NUM_C, CUR_C = (236, 224, 204), (150, 132, 100)
ROWS = [("ショックアンドオウ", "10x", "神のオーブ")] * 3  # 元の 2〜4 行目 (3 行とも同じ)
NUM_K, NUM_X2, ROW_W2 = 1.8, 147, 280  # 「10x」だけ太く 1.8 倍 (幅 320 でも読める)。その分 数を少し左・行を少し右へ
GEM = ROOT / "public" / "skill-art" / "SkillGemShockAndAwe_gem.webp"
RED, GOLD = (232, 32, 32), (226, 178, 70)


def font(px: float) -> ImageFont.FreeTypeFont:
    return ImageFont.truetype(str(FONTS / "NotoSansJP-Medium.ttf"), round(px))


def row(s: float, gap: float = 0) -> Image.Image:
    """1 行を s 倍で描く。gap = 品名と数の間を足す幅 (元の px)。"""
    name, num, cur = ROWS[0]
    w, h = round((ROW_W2 + gap) * s), round(ROW_H * s)
    im = Image.new("RGBA", (w, h), (*BG, 255))
    d = ImageDraw.Draw(im)
    d.line([(0, 0), (w, 0)], fill=SEP, width=max(2, round(s)))
    gem = Image.open(GEM).convert("RGBA").resize((round(ICON_D * s),) * 2, Image.LANCZOS)
    im.alpha_composite(gem, (round((ICON_CX - ICON_D / 2) * s), (h - gem.height) // 2))
    f = font(TEXT_EM * s)
    cy = h / 2 + s * 0.5
    # 品名は上から下へ色が変わる (元の字のまま)
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).text((NAME_X * s, cy), name, font=f, anchor="lm", fill=255)
    grad = Image.new("RGBA", (w, h))
    gd = ImageDraw.Draw(grad)
    (r0, g0, b0), (r1, g1, b1) = NAME_C
    for y in range(h):
        t = min(1.0, max(0.0, (y - h * 0.3) / (h * 0.4)))
        gd.line([(0, y), (w, y)], fill=(round(r0 + (r1 - r0) * t), round(g0 + (g1 - g0) * t), round(b0 + (b1 - b0) * t), 255))
    im.paste(grad, (0, 0), mask)
    fb = ImageFont.truetype(str(FONTS / "NotoSansJP-Bold.ttf"), round(TEXT_EM * NUM_K * s))
    nx = (NUM_X2 + gap) * s
    d.text((nx, cy), num, font=fb, anchor="lm", fill=NUM_C, stroke_width=max(1, round(s * 0.4)), stroke_fill=BG)
    cx = max((CUR_X + gap) * s, nx + d.textlength(num, font=fb) + 5 * s)
    d.text((cx, cy), cur, font=f, anchor="lm", fill=CUR_C)
    return im


def ledger(s: float, gap: float = 0) -> Image.Image:
    rows = [row(s, gap) for _ in ROWS]
    im = Image.new("RGBA", (rows[0].width, sum(r.height for r in rows)), (*BG, 255))
    for i, r in enumerate(rows):
        im.alpha_composite(r, (0, i * r.height))
    return im


def framed(im: Image.Image, border: int, color: tuple[int, int, int]) -> Image.Image:
    out = Image.new("RGBA", (im.width + border * 2, im.height + border * 2), (*color, 255))
    out.alpha_composite(im, (border, border))
    return out


def with_shadow(im: Image.Image, pad: int, off: tuple[int, int] = (10, 14), blur: int = 12) -> Image.Image:
    out = Image.new("RGBA", (im.width + pad * 2, im.height + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", out.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 170), (pad + off[0], pad + off[1]), im.getchannel("A"))
    out.alpha_composite(sh.filter(ImageFilter.GaussianBlur(blur)))
    out.alpha_composite(im, (pad, pad))
    return out.crop(out.getbbox())


def ring(d: ImageDraw.ImageDraw, box: tuple[float, float, float, float], width: int) -> None:
    """手で描いたような赤丸 (白い縁つき、少し重ねて 2 周)."""
    x0, y0, x1, y1 = box
    cx, cy, rx, ry = (x0 + x1) / 2, (y0 + y1) / 2, (x1 - x0) / 2, (y1 - y0) / 2
    pts = []
    for i in range(0, 380, 4):
        a = math.radians(i - 100)
        k = 1 + 0.035 * math.sin(math.radians(i * 2)) + (0.04 if i > 340 else 0)
        pts.append((cx + rx * k * math.cos(a), cy + ry * k * math.sin(a)))
    d.line(pts, fill="white", width=width + 8, joint="curve")
    d.line(pts, fill=RED, width=width, joint="curve")


def arrow(d: ImageDraw.ImageDraw, p0: tuple[float, float], p1: tuple[float, float], width: int, head: int) -> None:
    ang = math.atan2(p1[1] - p0[1], p1[0] - p0[0])
    base = (p1[0] - head * math.cos(ang), p1[1] - head * math.sin(ang))
    l = (base[0] + head * 0.6 * math.sin(ang), base[1] - head * 0.6 * math.cos(ang))
    r = (base[0] - head * 0.6 * math.sin(ang), base[1] + head * 0.6 * math.cos(ang))
    for col, extra in (("white", 8), (RED, 0)):
        d.line([p0, base], fill=col, width=width + extra)
        d.polygon([p1, l, r], fill=col, outline=col if extra == 0 else "white", width=extra // 2 or 1)


def base(zx: int) -> tuple[Image.Image, int, int, Image.Image]:
    canvas = T.bg()
    z, s = T.zundamon()
    zz = T.zzz(s)
    zy = H - z.height
    canvas.alpha_composite(z, (zx, zy))
    canvas.alpha_composite(zz, (zx + z.width // 2 + round(120 * s) - 30, zy + round(20 * s)))
    return canvas, zx, z.width, z


def a1() -> tuple[Image.Image, Image.Image]:
    """ずんだもん左寄り・右に履歴を約 5 度傾けて太い白縁と影、「10x 神のオーブ」に赤丸."""
    s = 2.7
    card = framed(ledger(s), 14, (255, 255, 255))
    pad = 70
    big = Image.new("RGBA", (card.width + pad * 2, card.height + pad * 2), (0, 0, 0, 0))
    big.alpha_composite(card, (pad, pad))
    d = ImageDraw.Draw(big)
    x0 = pad + 14 + (NUM_X2 - 14) * s
    x1 = pad + 14 + (ROW_W2 + 4) * s + 26
    ring(d, (x0, pad - 34, x1, big.height - pad + 34), 10)
    tilt = big.rotate(5, resample=Image.BICUBIC, expand=True)
    part = with_shadow(tilt, 30)
    canvas, *_ = base(0)
    px = W - part.width - 6
    py = (SAFE_TOP + SAFE_BOTTOM) // 2 - part.height // 2 + 28  # Z を隠さない
    canvas.alpha_composite(part, (px, py))
    return canvas, part


def a2() -> tuple[Image.Image, Image.Image]:
    """ずんだもん真ん中・履歴をその前 (胸から下) に横長で大きく。顔は隠さない."""
    s = 2.55
    card = framed(ledger(s, gap=60), 10, (255, 255, 255))
    part = with_shadow(card, 30)
    canvas, zx, zw, _ = base((W - 644) // 2)
    px = (W - part.width) // 2 + 6
    py = SAFE_BOTTOM - part.height + 30  # 影の分だけ下の線を越えてよい (影は大事な物でない)
    canvas.alpha_composite(part, (px, py))
    return canvas, part


def a3() -> tuple[Image.Image, Image.Image]:
    """3 行を 1 行ずつ別の札にばらし、右へ少しずつずらして重ねる。金の縁・赤い矢印."""
    s = 2.55
    cards = [framed(row(s), 7, GOLD) for _ in ROWS]
    step_x, step_y = 46, cards[0].height - 12
    layer_w = cards[0].width + step_x * 2 + 120
    layer_h = cards[0].height + step_y * 2 + 60
    layer = Image.new("RGBA", (layer_w, layer_h), (0, 0, 0, 0))
    for i, c in enumerate(cards):
        layer.alpha_composite(with_shadow(c, 20, (6, 8), 8), (i * step_x, i * step_y))
    layer = layer.crop(layer.getbbox())
    canvas, *_ = base(0)
    px = W - layer.width - 10
    py = (SAFE_TOP + SAFE_BOTTOM) // 2 - layer.height // 2 + 30  # Z を隠さない
    canvas.alpha_composite(layer, (px, py))
    # 赤い矢印: 下の札の右の下から、いちばん下の札の「10x」へ
    d = ImageDraw.Draw(canvas)
    tip = (px + 2 * step_x + 20 + (NUM_X2 + 12) * s, py + 2 * step_y + 20 + 7 + ROW_H * s + 10)
    arrow(d, (tip[0] + 150, min(SAFE_BOTTOM - 8, tip[1] + 95)), tip, 18, 56)
    part = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    part.alpha_composite(layer, (px, py))
    arrow(  # 矢印も透過の物に入れる
        ImageDraw.Draw(part), (tip[0] + 150, min(SAFE_BOTTOM - 8, tip[1] + 95)), tip, 18, 56)
    return canvas, part.crop(part.getbbox())


def main() -> None:
    for name, fn in (("A1", a1), ("A2", a2), ("A3", a3)):
        canvas, part = fn()
        canvas.convert("RGB").save(OUT / f"候補_{name}.png")
        part.save(OUT / f"透過_売れた履歴_{name}.png")
        canvas.convert("RGB").resize((320, 180), Image.LANCZOS).save(
            ROOT / "video" / "cache" / "thumb" / f"check320_{name}.png")
        print(name, part.size, file=sys.stderr)


if __name__ == "__main__":
    main()

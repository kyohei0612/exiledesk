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


A1_S, A1_PAD, A1_TILT, A1_GAP = 2.7, 70, 5, 12  # 赤丸の線が通るよう、品名と 10x の間を元の 12px 分広げる (12-28 の 2 回目)
RING_W, RING_CLEAR = 10, 8  # 赤丸の線の太さ (白い縁は +8) と、字との間の空き


def _old_center() -> tuple[float, float]:
    """12-28 の 1 回目の A1 で札の真ん中が来た所 (場所と傾きは変えない、ブラック 12-28)."""
    card = framed(ledger(A1_S), 14, (255, 255, 255))
    big = Image.new("RGBA", (card.width + A1_PAD * 2, card.height + A1_PAD * 2), (0, 0, 0, 0))
    big.alpha_composite(card, (A1_PAD, A1_PAD))
    d = ImageDraw.Draw(big)
    ring(d, (A1_PAD + 14 + (NUM_X2 - 14) * A1_S, A1_PAD - 34,
             A1_PAD + 14 + (ROW_W2 + 4) * A1_S + 26, big.height - A1_PAD + 34), 10)
    tilt = big.rotate(A1_TILT, resample=Image.BICUBIC, expand=True)
    pad = 30
    full = Image.new("RGBA", (tilt.width + pad * 2, tilt.height + pad * 2), (0, 0, 0, 0))
    sh = Image.new("RGBA", full.size, (0, 0, 0, 0))
    sh.paste((0, 0, 0, 170), (pad + 10, pad + 14), tilt.getchannel("A"))
    full.alpha_composite(sh.filter(ImageFilter.GaussianBlur(12)))
    full.alpha_composite(tilt, (pad, pad))
    bx, by, bx1, by1 = full.getbbox()
    pw, ph = bx1 - bx, by1 - by
    px = W - pw - 6
    py = (SAFE_TOP + SAFE_BOTTOM) // 2 - ph // 2 + 28
    return px - bx + pad + tilt.width / 2, py - by + pad + tilt.height / 2


def ring_fit(card: Image.Image, x_split: float) -> list[tuple[float, float]]:
    """3 行の「10x 神のオーブ」だけを囲む線 (角の丸い楕円 = 超楕円)。どの字にも掛からないかを字の形で確かめる."""
    lum = card.convert("L").point(lambda v: 255 if v > 70 else 0)
    inner = lum.crop((14, 14, card.width - 14, card.height - 14))  # 白い縁を外した字だけ
    text = Image.new("L", card.size, 0)
    text.paste(inner, (14, 14))
    icon_end = 14 + (ICON_CX + ICON_D / 2 + 2) * A1_S
    ImageDraw.Draw(text).rectangle((0, 0, icon_end, card.height), fill=0)
    right = text.copy()
    ImageDraw.Draw(right).rectangle((0, 0, x_split, card.height), fill=0)
    left = text.copy()
    ImageDraw.Draw(left).rectangle((x_split, 0, card.width, card.height), fill=0)
    rb, lb = right.getbbox(), left.getbbox()
    assert rb and lb
    name_end, x_l, y_t, x_r, y_b = lb[2], rb[0], rb[1], rb[2], rb[3]
    edge_l = (name_end + x_l) / 2  # 品名と 10x のちょうど間を線が通る
    margin = x_l - edge_l
    assert margin >= RING_W / 2 + 4 + RING_CLEAR, (margin, "品名と 10x の間が狭い")
    cx = (edge_l + x_r + margin) / 2
    a = cx - edge_l
    cy = (y_t + y_b) / 2
    grow = (RING_W + 8) // 2 + RING_CLEAR
    hit = text.filter(ImageFilter.MaxFilter(grow * 2 + 1))
    for n in (4, 5, 6):  # 角の丸みの強さ (大きいほど四角に近い)。丸に近い方から試す
        b = (y_b - y_t) / 2 + grow
        for _ in range(40):
            pts = []
            for i in range(0, 372, 3):
                t = math.radians(i - 180)
                c, sn = math.cos(t), math.sin(t)
                k = 1 + (0.02 if i > 356 else 0)  # 描き終わりが少し外へ重なる (手で描いた形)
                pts.append((cx + a * k * math.copysign(abs(c) ** (2 / n), c),
                            cy + b * k * math.copysign(abs(sn) ** (2 / n), sn)))
            ok = all(hit.getpixel((min(card.width - 1, max(0, round(x))), min(card.height - 1, max(0, round(y))))) == 0
                     for x, y in pts if 0 <= x < card.width and 0 <= y < card.height)
            if ok:
                return pts
            b += 4
    raise SystemExit("赤丸が字に掛からない形が見つからない")


def a1() -> tuple[Image.Image, Image.Image]:
    """ずんだもん左寄り・右に履歴を約 5 度傾けて太い白縁と影、「10x 神のオーブ」に赤丸.

    12-28 の 2 回目 (オーナー「A1で調整しよう丸の位置調整してくれ」): 赤丸は 3 行の「10x 神のオーブ」だけをちょうど囲み、
    線はどの字にも掛けない。履歴・赤丸は 1280×720 の別々の透過にして、重ねれば同じ位置になる形で出す。
    """
    s = A1_S
    card = framed(ledger(s, gap=A1_GAP), 14, (255, 255, 255))
    pad = A1_PAD
    big = Image.new("RGBA", (card.width + pad * 2, card.height + pad * 2), (0, 0, 0, 0))
    big.alpha_composite(card, (pad, pad))
    x_split = 14 + (NUM_X2 + A1_GAP - 3) * s  # これより左が品名
    pts = [(x + pad, y + pad) for x, y in ring_fit(card, x_split)]
    rl = Image.new("RGBA", big.size, (0, 0, 0, 0))
    rd = ImageDraw.Draw(rl)
    rd.line(pts, fill="white", width=RING_W + 8, joint="curve")
    rd.line(pts, fill=RED, width=RING_W, joint="curve")
    tilt = big.rotate(A1_TILT, resample=Image.BICUBIC, expand=True)
    rtilt = rl.rotate(A1_TILT, resample=Image.BICUBIC, expand=True)
    ccx, ccy = _old_center()
    ox, oy = round(ccx - tilt.width / 2), round(ccy - tilt.height / 2)
    # 12-28 の 3 回目 (オーナー「画像の右端はくっつけておｋ→枠に」): 札の右上の角が画面の右の枠に届くまで右へ。
    # 右下の角の白縁は枠の外へ少し切れてよい。字と赤丸は切らない
    th = math.radians(A1_TILT)
    bx, by = big.width / 2, big.height / 2
    tr_x = tilt.width / 2 + (pad + card.width - bx) * math.cos(th) + (pad - by) * math.sin(th)
    ox += math.ceil(W - (ox + tr_x)) + 1  # 角のにじみの分 1px 外へ
    shadow_full = Image.new("RGBA", (tilt.width + 60, tilt.height + 60), (0, 0, 0, 0))
    shp = Image.new("RGBA", shadow_full.size, (0, 0, 0, 0))
    shp.paste((0, 0, 0, 170), (30 + 10, 30 + 14), tilt.getchannel("A"))
    shadow_full.alpha_composite(shp.filter(ImageFilter.GaussianBlur(12)))
    shadow_full.alpha_composite(tilt, (30, 30))
    whole = shadow_full.crop(shadow_full.getbbox())  # 切れていない札 (オーナーが自分で動かす用)
    whole.save(OUT / "透過_売れた履歴_A1_全体.png")
    wide = Image.new("RGBA", (W + tilt.width + 200, H + 200), (0, 0, 0, 0))  # 枠の外へ出る分を置いてから切る
    wide.alpha_composite(shadow_full, (ox - 30 + 100, oy - 30 + 100))
    led = wide.crop((100, 100, 100 + W, 100 + H))
    ringl = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    ringl.alpha_composite(rtilt, (ox, oy))
    rb = ringl.getbbox()
    assert rb and rb[1] >= SAFE_TOP and rb[3] <= SAFE_BOTTOM and rb[2] < W, ("赤丸が上下の字の場所に入るか切れる", rb)
    assert rtilt.getbbox()[2] + ox < W, "赤丸が右で切れる"
    text = card.convert("L").point(lambda v: 255 if v > 70 else 0)
    ImageDraw.Draw(text).rectangle((0, 0, card.width, card.height), outline=0, width=16)  # 白い縁は字でない
    tl = Image.new("L", big.size, 0)
    tl.paste(text, (pad, pad))
    tb = tl.rotate(A1_TILT, resample=Image.BICUBIC, expand=True).getbbox()
    assert tb and ox + tb[2] < W - 4, ("字が右で切れる", ox + tb[2])
    print("A1 右上の角", round(ox + tr_x, 1), "字の右の端", ox + tb[2], "赤丸", rb, file=sys.stderr)
    ringl.save(OUT / "透過_赤丸.png")
    canvas, *_ = base(0)
    canvas.alpha_composite(led)
    canvas.alpha_composite(ringl)
    return canvas, led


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
    want = sys.argv[1:] or ["A1", "A2", "A3"]  # 例: thumb_ledger.py A1 (A1 だけ作り直す)
    for name, fn in (("A1", a1), ("A2", a2), ("A3", a3)):
        if name not in want:
            continue
        canvas, part = fn()
        canvas.convert("RGB").save(OUT / f"候補_{name}.png")
        part.save(OUT / f"透過_売れた履歴_{name}.png")
        print(name, part.size, file=sys.stderr)


if __name__ == "__main__":
    main()

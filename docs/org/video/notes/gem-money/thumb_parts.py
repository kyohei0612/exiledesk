"""サムネの素材 3 つ (12-28) — 字はオーナーが自分で入れる。

オーナー 12-28 (ブラック 274 経由)「文字入れするから背景のみくれメタンなしで　ずんだもんにしようかな今日は　寝る奴」。
1. 背景だけ 1280×720 (5 列を同じ幅。真ん中の結晶の列も帯と文が全部見える)
2. 寝ているずんだもん (案 a・b の目を閉じて原石を抱えた絵) の透過 PNG と、Z の透過 PNG
3. 1 の真ん中に 2 を大きく置いた物 (大きい字は無し)
置き場 = video/output/gem_money-thumb/ (story_endgame1-thumb と同じ並び)。thumb.py (a・b) と thumb_metan.py はそのまま残す。

列の文は台本 script-all.md の章 2 と同じ事だけ、品名はジンのデータ。変な所で折れないよう 1 行ずつ手で区切る (1 行 6 字まで)。

使い方: video/.venv/Scripts/python.exe -I thumb_parts.py
"""

from __future__ import annotations

import random
import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

sys.path.insert(0, str(Path(__file__).resolve().parent))
import thumb as A  # noqa: E402  (案 a・b の台本。ずんだもんの絵・原石・Z をそのまま使う)

P = A.P
H, W, background, glow = A.H, A.W, P.background, A.glow
VIDEO = A.VIDEO
OUT = VIDEO / "output" / "gem_money-thumb"

# (アイコン, 帯の名前, 解説文の行, 帯の色)。[..] は赤。手順の順 (章 2)
COLUMNS = [
    ("gem_uncut_skill", "原石",
     ["スキルジェム", "の原石", "[安い低レベル]", "で作る", "当たりだけ", "[レベル20]の", "原石で仕上げ"], (40, 140, 200)),
    ("gemcutter", "プリズム",
     ["宝石細工師の", "プリズムで", "品質を[20%]", "まで上げる", "プリズム", "[4個]で", "[20%]の計算"], (60, 160, 90)),
    ("jeweller_perfect", "宝飾職人",
     ["宝飾職人の", "オーブ(完全)", "でソケット", "を[5個]に", "サポート", "ジェムを", "はめる穴"], (170, 110, 40)),
    ("vaal", "ヴァール",
     ["ヴァール", "オーブで", "コラプト", "[42神]で[40回]", "当たりは", "[レベル+1]と", "[品質23%]"], (180, 40, 50)),
    ("crystallised_corruption", "結晶",
     ["コラプトの", "結晶を", "[品質23%]に", "打つ", "[レベル+1]も", "付いたら", "[完成品]"], (120, 50, 170)),
]
CW = W // len(COLUMNS)  # 256
FONT = 38
LINE = 1.04


def runs(line: str) -> list[tuple[str, bool]]:
    out, red = [], False
    for ch in line:
        if ch in "[]":
            red = ch == "["
            continue
        out.append((ch, red))
    return out


def fit_font(lines_all: list[list[str]]) -> int:
    d = ImageDraw.Draw(Image.new("RGBA", (1, 1)))
    size = FONT
    while any(d.textlength(ln.replace("[", "").replace("]", ""), font=P.font(size)) > CW - 14
              for lines in lines_all for ln in lines):
        size -= 1
    return size


def column(key: str, name: str, lines: list[str], color: tuple[int, int, int], size: int,
           rng: random.Random) -> Image.Image:
    col = P.column(key, name, "", color, CW, rng)  # アイコン・帯・暗い地 (文は下で 1 行ずつ)
    d = ImageDraw.Draw(col)
    f = P.font(size)
    top = d.textbbox((0, 0), "冒", font=f, anchor="ls", stroke_width=4)[1]
    y = P.BAND_Y + P.BAND_H - top + 2
    for ln in lines:
        rs = runs(ln)
        x = (CW - sum(d.textlength(c, font=f) for c, _ in rs)) / 2
        for c, red in rs:
            d.text((x, y), c, font=f, fill=P.RED if red else "white", anchor="ls",
                   stroke_width=4, stroke_fill=(10, 6, 6))
            x += d.textlength(c, font=f)
        y += size * LINE
    return col


def bg() -> Image.Image:
    size = fit_font([c[2] for c in COLUMNS])
    canvas = background(random.Random(20261228))
    for i, (key, name, lines, color) in enumerate(COLUMNS):
        canvas.alpha_composite(column(key, name, lines, color, size, random.Random(20261228 + i)), (i * CW, 0))
        if i:
            ImageDraw.Draw(canvas).line([(i * CW, 0), (i * CW, H)], fill="white", width=4)
    print("desc font", size, file=sys.stderr)
    return canvas


# 案 a の置き方 (ずんだもんの高さ 700 の全身を胸から上 0.62 で切り、原石 216px を胸に) を元の絵の比で大きくする
CROP, ZH = 0.62, 700
# 切った後の高さ ≒ 700 (元の絵 1388 の 0.62 = 860 を 0.81 倍、引き伸ばさない)
# 原石は外した (オーナー 12-28「ずんだもんの真ん中の原石いらんな」)。原石ありの版は GEM = 180 (案 a の大きさで)・DROP = 40 (案 a より下げる量)
GEM, DROP = 0, 40


def zundamon() -> tuple[Image.Image, float]:
    art = A.zundamon_sleepy()
    body = art.crop((0, 0, art.width, int(art.height * CROP)))
    k = ZH / body.height
    assert k <= 1.0, k
    body = body.resize((round(body.width * k), ZH), Image.LANCZOS)
    s = k / (700 / art.height)  # 案 a からの大きさの倍
    # 案 a: ずんだもん (全身の高さ 700) の上の端から 101px・左右の真ん中に、原石 216px (光の縁 18px 込みで置いた)
    out = body
    if GEM:
        gem = A.gem_art(round(GEM * s))  # 案 a の 216px より少し小さく (顔を隠さない・引き伸ばしのぼけを減らす)
        gx = body.width // 2 - gem.width // 2
        gy = round((101 + DROP) * s) - round(18 * s) + round((216 - GEM) * s) // 2
        pad = max(0, -gy)
        out = Image.new("RGBA", (body.width, body.height + pad), (0, 0, 0, 0))
        out.alpha_composite(body, (0, pad))
        out.alpha_composite(gem, (gx, gy + pad))
        out = out.crop((0, 0, out.width, ZH + pad))
    g = glow(out, (255, 255, 255), round(7 * s))
    edge = (g.height - out.height) // 2  # 白い縁の分。切った下の端に縁は要らないので落とす (画面の下の端まで届かせる)
    return g.crop((0, 0, g.width, g.height - edge)), s


def zzz(s: float) -> Image.Image:
    im = Image.new("RGBA", (600, 500), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    x, y = 60, 420
    for i, (dx, dy, sz) in enumerate([(0, 0, 40), (45, -35, 52), (95, -80, 64)]):
        d.text((x + dx * s, y + dy * s), "z" if i < 2 else "Z", font=P.font(round(sz * s)), fill=(200, 230, 255),
               anchor="mm", stroke_width=round(5 * s), stroke_fill=(20, 20, 40))
    box = im.getbbox()
    assert box
    return im.crop(box)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    back = bg()
    z, s = zundamon()
    zz = zzz(s)
    if "--all" in sys.argv:  # 背景だけと Z は 12-28 の 1 回目で済み (同じ物ができる)
        back.convert("RGB").save(OUT / "背景だけ_1280x720.png")
        zz.save(OUT / "透過_Z.png")
    z.save(OUT / "透過_ずんだもん_寝る.png")
    comp = back.copy()
    zx, zy = (W - z.width) // 2, H - z.height  # 下の端まで
    comp.alpha_composite(z, (zx, zy))
    comp.alpha_composite(zz, (zx + z.width // 2 + round(120 * s) - 30, zy + round(20 * s)))
    comp.convert("RGB").save(OUT / "背景とずんだもん_1280x720.png")
    print(OUT, z.size, zz.size, round(s, 2), file=sys.stderr)


if __name__ == "__main__":
    main()

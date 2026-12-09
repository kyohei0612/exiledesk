# ruff: noqa: E501
"""チャンネルのバナーを PoE2 の雰囲気で作り直す案 (オーナー 12-09「もうちょっとおしゃれにしようかPOE2っぽく雰囲気含め」).

地・金の枠・字は 100tech の動画のスライド (docs/org/video/notes/100tech/anim_lib.py) と同じ作り。
YouTube の決まり: 2560x1440、真ん中 1546x423 (SAFE) が全端末で見える。PC は横いっぱい x 高さ 423、テレビは全部。
名前・2 人 (坂本アヒル氏の立ち絵、動画利用・改変可・クレジット任意)・初心者向けの一言は SAFE の中に入れる。

python -I scripts/banner_poe2.py <出す所>
→ 案ごとに banner-<案>.png (2560x1440) と banner-<案>-devices.png (テレビ・PC・スマホの見え方)
"""

from __future__ import annotations

import sys
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from poe2tube.render.tachie import render_tachie  # noqa: E402

W, H = 2560, 1440
SAFE = (W // 2 - 773, H // 2 - 212, W // 2 + 773, H // 2 + 211)  # 全端末で見える所
PC = (0, SAFE[1], W, SAFE[3])  # PC の見える所 (横いっぱい)
ICONS = ROOT / "assets" / "icons"
TITLE, SUB, TAG = (
    "チョコバナナ",
    "PoE2 初心者向け 解説チャンネル",
    "ずんだもん × 四国めたん で、初心者向けにやさしく解説",
)

CSS = """
*{box-sizing:border-box;margin:0;padding:0}
body{width:2560px;height:1440px;overflow:hidden;position:relative;background:#0b0807;color:#e8dcc0;
font-family:"Noto Serif JP","Yu Mincho",serif}
.abs{position:absolute}
#stone{position:absolute;inset:0;
background:radial-gradient(ellipse at 50% 50%,rgba(0,0,0,0) 30%,rgba(0,0,0,.88) 100%),
url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='600' height='600'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3' seed='4'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .35  0 0 0 .5 0'/></filter><rect width='600' height='600' filter='url(%23n)' opacity='.55'/></svg>"),
url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='2560' height='1440'><filter id='m'><feTurbulence type='fractalNoise' baseFrequency='.003 .006' numOctaves='4' seed='9' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .22  0 0 0 0 .16  0 0 0 0 .11  0 0 0 .9 -.25'/></filter><rect width='2560' height='1440' filter='url(%23m)'/></svg>"),
linear-gradient(135deg,#1b1511,#0e0a08 60%,#17100c);
background-size:auto,600px 600px,2560px 1440px,auto;background-repeat:no-repeat,repeat,no-repeat,no-repeat}
.glow{position:absolute;border-radius:50%}
.p{position:absolute;border-radius:50%;background:#ff7a3a;box-shadow:0 0 14px 5px rgba(255,90,30,.6)}
.band{position:absolute;left:0;width:2560px;background:linear-gradient(#17110c,#0d0907);
border-top:4px solid #8a7340;border-bottom:4px solid #8a7340;
box-shadow:0 -10px 0 -4px #0b0807,0 10px 0 -4px #0b0807,0 -14px 0 -6px #5e4e2b,0 14px 0 -6px #5e4e2b,0 0 80px rgba(0,0,0,.9)}
.cn{position:absolute;color:#c9a95a;font-size:56px;line-height:1;text-shadow:0 0 14px #000}
.title{font-weight:900;letter-spacing:10px;line-height:1;white-space:nowrap;
background:linear-gradient(#fff4cc 0%,#ffd777 40%,#c9902e 70%,#8a5a1a 100%);-webkit-background-clip:text;color:transparent;
filter:drop-shadow(0 4px 0 #000) drop-shadow(0 0 30px rgba(217,140,40,.55))}
.sub{white-space:nowrap;font-weight:900;color:#f0e2bd;text-shadow:0 3px 0 #000,0 0 20px rgba(0,0,0,.9)}
.tag{white-space:nowrap;font-family:"Noto Sans JP","Yu Gothic UI",sans-serif;font-weight:700;color:#c9b48a;text-shadow:0 2px 0 #000}
.rule{height:3px;background:linear-gradient(90deg,rgba(201,169,90,0),#c9a95a 20%,#c9a95a 80%,rgba(201,169,90,0))}
.ico{position:absolute;opacity:.22;filter:grayscale(.3) drop-shadow(0 0 20px #000)}
.ch{position:absolute;filter:drop-shadow(0 0 30px rgba(0,0,0,.9)) drop-shadow(0 0 4px rgba(0,0,0,.8))}
.ring{position:absolute;border-radius:50%;border:6px solid #8a7340;
box-shadow:0 0 0 6px #0b0807,0 0 0 10px #5e4e2b,inset 0 0 50px #000,0 0 60px rgba(217,140,40,.35);
background:radial-gradient(circle,#2a2114,#0d0907 70%);overflow:hidden}
.red{color:#e0503a}
"""


def _img(path: Path) -> str:
    return path.resolve().as_uri()


def _embers(seed: int, n: int, box: tuple[int, int, int, int]) -> str:
    out, x = [], seed
    for _ in range(n):
        x = (x * 1103515245 + 12345) % 2**31
        px = box[0] + x % (box[2] - box[0])
        x = (x * 1103515245 + 12345) % 2**31
        py = box[1] + x % (box[3] - box[1])
        s = 3 + x % 6
        out.append(
            f'<div class=p style="left:{px}px;top:{py}px;width:{s}px;height:{s}px;opacity:{0.35 + (x % 60) / 100:.2f}"></div>'
        )
    return "".join(out)


def _icons(items: list[tuple[str, int, int, int]]) -> str:
    return "".join(
        f'<img class=ico src="{_img(ICONS / f)}" style="left:{x}px;top:{y}px;width:{s}px">'
        for f, x, y, s in items
    )


def _corners(box: tuple[int, int, int, int]) -> str:
    x0, t, r, b = box
    return "".join(
        f'<div class=cn style="left:{x - 28}px;top:{y - 28}px">◆</div>'
        for x, y in ((x0, t), (r, t), (x0, b), (r, b))
    )


def _bg(glow: str) -> str:
    return f"<div id=stone></div>{glow}"


def _ch(path: Path, x: int, top: int, h: int, cut: int | None = None) -> str:
    """立ち絵 (高さ h)。cut = この y より下を切る (帯の下の縁など)。"""
    clip = (
        f";clip-path:inset(-80px -80px {max(0, top + h - cut)}px -80px)" if cut else ""
    )  # 影は切らない
    return f'<img class=ch src="{_img(path)}" style="left:{x}px;top:{top}px;height:{h}px{clip}">'


def opt_a(z: Path, m: Path) -> str:
    """案 A 石板の帯: 真ん中に金の縁の帯、2 人は帯の左右の端から胸まで、名前は真ん中。"""
    by0, by1 = SAFE[1] - 30, SAFE[3] + 30
    glow = '<div class=glow style="left:780px;top:220px;width:1000px;height:1000px;background:radial-gradient(circle,rgba(190,110,40,.22),rgba(190,110,40,0) 62%)"></div>'
    deco = _icons(
        [
            ("chaos.png", 180, 160, 200),
            ("divine.png", 2150, 170, 210),
            ("exalt.png", 360, 1110, 190),
            ("essence_breach.png", 2010, 1080, 230),
            ("OmenofDextralExaltation.png", 1180, 1120, 190),
            ("OmenofSinistralExaltation.png", 1220, 110, 180),
        ]
    )
    return (
        _bg(glow)
        + _embers(7, 70, (0, 0, W, H))
        + deco
        + f'<div class=band style="top:{by0}px;height:{by1 - by0}px"></div>'
        + _corners((60, by0, W - 60, by1))
        + _ch(z, SAFE[0] - 40, SAFE[1] + 40, 760, by1 - 4)
        + _ch(m, SAFE[2] - 380, SAFE[1] + 34, 760, by1 - 4)
        + f'<div class=abs style="left:{SAFE[0] + 330}px;top:{SAFE[1] + 34}px;width:{SAFE[2] - SAFE[0] - 660}px;text-align:center">'
        + '<div class=sub style="font-size:38px;letter-spacing:8px;color:#b08d45">― Path of Exile 2 ―</div>'
        + f'<div class=title style="font-size:136px;margin-top:14px;letter-spacing:6px">{TITLE}</div>'
        + '<div class=rule style="margin:24px 40px 20px"></div>'
        + '<div class=sub style="font-size:46px"><span class=red>PoE2</span> 初心者向け 解説チャンネル</div>'
        + f'<div class=tag style="font-size:28px;margin-top:12px">{TAG}</div></div>'
    )


CREST = (
    # 金の線のチョコバナナの紋 (12-09 の気づき「元の絵は暗い地で浮く」→ 線の紋の案)
    "<svg viewBox='0 0 200 200' width='100%' height='100%' xmlns='http://www.w3.org/2000/svg'>"
    "<defs><linearGradient id='g' x1='0' y1='0' x2='0' y2='1'><stop offset='0' stop-color='#fff0c0'/>"
    "<stop offset='.5' stop-color='#e0b65a'/><stop offset='1' stop-color='#9a6a22'/></linearGradient>"
    "<clipPath id='band'><path d='M34,166 C38,94 92,40 166,28 C178,26 182,42 172,48 C132,74 102,118 92,170 C88,186 36,186 34,166 Z'/></clipPath><clipPath id='tip'><path d='M30,0 L200,0 L200,170 Z'/></clipPath></defs>"
    "<path d='M34,166 C38,94 92,40 166,28 C178,26 182,42 172,48 C132,74 102,118 92,170 C88,186 36,186 34,166 Z' fill='rgba(240,200,90,.28)' stroke='url(#g)' stroke-width='7' stroke-linejoin='round'/>"
    "<g clip-path='url(#tip)'><path d='M34,166 C38,94 92,40 166,28 C178,26 182,42 172,48 C132,74 102,118 92,170 C88,186 36,186 34,166 Z' fill='#4a2a12' stroke='url(#g)' stroke-width='7' stroke-linejoin='round'/>"
    "<g stroke='#ffd777' stroke-width='4' stroke-linecap='round'><line x1='96' y1='70' x2='104' y2='64'/><line x1='118' y1='54' x2='122' y2='62'/>"
    "<line x1='140' y1='42' x2='148' y2='40'/><line x1='112' y1='76' x2='120' y2='78'/><line x1='132' y1='62' x2='138' y2='56'/><line x1='156' y1='38' x2='160' y2='45'/></g></g>"
    "<path d='M62,40 C80,66 100,86 128,104' fill='none' stroke='url(#g)' stroke-width='5' stroke-linecap='round' clip-path='url(#band)'/>"
    "<path d='M38,170 L28,190' stroke='url(#g)' stroke-width='9' stroke-linecap='round'/>"
    "<path d='M56,150 C60,128 68,112 78,100' fill='none' stroke='#fff0c0' stroke-width='3' opacity='.55' stroke-linecap='round'/>"
    "</svg>"
)


def opt_b(z: Path, m: Path, icon: Path, line: bool = False) -> str:
    """案 B 紋章: 左に金の輪のチョコバナナの紋 (line = 金の線の紋)、真ん中に名前、右に 2 人並び (テレビでは全身が見える)。
    2 人は顔がどちらも全部見えるよう横に並べ、めたんを少し手前に (オーナー 12-09「変にならんようにして」)。"""
    glow = '<div class=glow style="left:300px;top:200px;width:1100px;height:1100px;background:radial-gradient(circle,rgba(190,110,40,.25),rgba(190,110,40,0) 60%)"></div>'
    deco = _icons(
        [
            ("chaos.png", 120, 1120, 170),
            ("exalt_greater.png", 2280, 120, 180),
            ("divine.png", 160, 110, 170),
            ("OmenofCatalysingExaltation.png", 1500, 1150, 170),
        ]
    )
    ring = 260
    tx = SAFE[0] + 30 + ring + 50
    return (
        _bg(glow)
        + _embers(23, 80, (0, 0, W, H))
        + deco
        + '<div class=abs style="left:70px;top:70px;right:70px;bottom:70px;border:3px solid #8a7340;box-shadow:inset 0 0 0 9px #0b0807,inset 0 0 0 11px #5e4e2b"></div>'
        + _corners((70, 70, W - 70, H - 70))
        + f'<div class=ring style="left:{SAFE[0] + 30}px;top:{SAFE[1] + 80}px;width:{ring}px;height:{ring}px">'
        + (
            f'<div style="padding:22px;width:100%;height:100%">{CREST}</div></div>'
            if line
            else f'<img src="{_img(icon)}" style="width:100%;height:100%;object-fit:cover;filter:sepia(.5) saturate(.8) brightness(.85) contrast(1.05)"></div>'
        )
        + f'<div class=abs style="left:{tx}px;top:{SAFE[1] + 96}px">'
        + f'<div class=title style="font-size:98px;letter-spacing:6px">{TITLE}</div>'
        + '<div class=rule style="margin:24px 0 18px;background:linear-gradient(90deg,#c9a95a,#c9a95a 70%,rgba(201,169,90,0))"></div>'
        + '<div class=sub style="font-size:38px"><span class=red>PoE2</span> 初心者向け 解説チャンネル</div>'
        + f'<div class=tag style="font-size:23px;margin-top:12px">{TAG}</div></div>'
        + _ch(z, SAFE[2] - 680, SAFE[1] + 48, 820, H - 74)
        + _ch(m, SAFE[2] - 420, SAFE[1] + 30, 840, H - 74)
    )


def opt_c(z: Path, m: Path) -> str:
    """案 C 炎の門: 赤い火の照り、名前は大きく真ん中、2 人は左右の下の縁から顔を出す (動画の顔の出方と同じ)。"""
    glow = (
        '<div class=glow style="left:680px;top:120px;width:1200px;height:1200px;background:radial-gradient(circle,rgba(200,60,30,.30),rgba(200,60,30,0) 60%)"></div>'
        '<div class=glow style="left:-300px;top:700px;width:1100px;height:1100px;background:radial-gradient(circle,rgba(190,110,40,.18),rgba(190,110,40,0) 60%)"></div>'
        '<div class=glow style="left:1800px;top:-300px;width:1100px;height:1100px;background:radial-gradient(circle,rgba(190,110,40,.18),rgba(190,110,40,0) 60%)"></div>'
    )
    chain = "background:repeating-linear-gradient(90deg,#b8964a 0 34px,#4a3a1c 34px 44px);height:16px;border-radius:8px;box-shadow:0 0 10px #000"
    deco = _icons(
        [
            ("essence_breach.png", 260, 180, 220),
            ("OmenofGreaterExaltation.png", 2100, 160, 220),
            ("chaos.png", 300, 1080, 200),
            ("exalt_perfect.png", 2080, 1060, 210),
        ]
    )
    cut = SAFE[3] + 6
    return (
        _bg(glow)
        + _embers(41, 110, (0, 0, W, H))
        + deco
        + f'<div class=abs style="left:60px;top:{SAFE[1] - 60}px;width:{W - 120}px;{chain}"></div>'
        + f'<div class=abs style="left:60px;top:{cut}px;width:{W - 120}px;{chain}"></div>'
        + _ch(z, SAFE[0] - 30, SAFE[1] + 120, 700, cut)
        + _ch(m, SAFE[2] - 340, SAFE[1] + 116, 700, cut)
        + f'<div class=abs style="left:{SAFE[0]}px;top:{SAFE[1] + 26}px;width:{SAFE[2] - SAFE[0]}px;text-align:center">'
        + '<div class=sub style="font-size:42px;letter-spacing:6px"><span class=red>PoE2</span> 初心者向け 解説チャンネル</div>'
        + f'<div class=title style="font-size:150px;margin-top:20px;letter-spacing:8px">{TITLE}</div></div>'
        + f'<div class=abs style="left:{SAFE[0] + 330}px;top:{SAFE[3] - 100}px;width:{SAFE[2] - SAFE[0] - 660}px;height:70px;'
        + "background:linear-gradient(#2a2114,#14100b);border:3px solid #8a7340;box-shadow:0 0 0 3px #0b0807,0 0 24px #000;"
        + f'display:flex;align-items:center;justify-content:center"><div class=tag style="font-size:28px;color:#f0e2bd">{TAG}</div></div>'
    )


def devices(src: Path, dst: Path, label: str) -> None:
    """テレビ (全部)・PC (横いっぱい x 423)・スマホ (真ん中 1546x423) の見え方を 1 枚に並べる。"""
    im = Image.open(src).convert("RGB")
    font = ImageFont.truetype("C:/Windows/Fonts/meiryob.ttc", 34)
    tv = im.resize((1280, 720), Image.Resampling.LANCZOS)
    pc = im.crop(PC).resize((1280, 212), Image.Resampling.LANCZOS)
    sp = im.crop(SAFE).resize((900, 246), Image.Resampling.LANCZOS)
    sheet = Image.new("RGB", (1360, 720 + 212 + 246 + 4 * 70), "#26221e")
    d = ImageDraw.Draw(sheet)
    y = 20
    d.text((40, y), f"{label}", fill="#ffd777", font=font)
    y += 60
    for name, pic in (
        ("テレビ (全部見える)", tv),
        ("PC (横いっぱい・高さ 423)", pc),
        ("スマホ (真ん中 1546x423)", sp),
    ):
        d.text((40, y), name, fill="#e8dcc0", font=font)
        y += 48
        sheet.paste(pic, (40, y))
        if pic is tv:  # テレビの絵に PC とスマホの見える所の線
            k = 1280 / W
            d.rectangle(
                [40 + PC[0] * k, y + PC[1] * k, 40 + PC[2] * k - 1, y + PC[3] * k],
                outline="#5fd068",
                width=3,
            )
            d.rectangle(
                [40 + SAFE[0] * k, y + SAFE[1] * k, 40 + SAFE[2] * k, y + SAFE[3] * k],
                outline="#ff5a3a",
                width=3,
            )
        y += pic.height + 22
    sheet.crop((0, 0, 1360, y)).save(dst)


def main() -> None:
    out = Path(sys.argv[1])
    out.mkdir(parents=True, exist_ok=True)
    tmp = out / "_parts"
    tmp.mkdir(exist_ok=True)
    chars = {}
    for who, emo in (("zundamon", "happy"), ("metan", "normal")):
        p = tmp / f"{who}.png"
        render_tachie(who, emo, 1, 1000).save(p)  # type: ignore[arg-type]
        chars[who] = p
    z, m = chars["zundamon"], chars["metan"]
    icon = ROOT / "assets" / "brand" / "chocobanana_icon_flat_bg.png"
    pages = {
        "A-band": opt_a(z, m),
        "B-crest": opt_b(z, m, icon),
        "B-crest-line": opt_b(z, m, icon, line=True),
        "C-gate": opt_c(z, m),
    }
    with sync_playwright() as pw:
        br = pw.chromium.launch(channel="chrome")
        pg = br.new_page(viewport={"width": W, "height": H})
        for name, body in pages.items():
            html = tmp / f"{name}.html"
            html.write_text(
                f"<html lang=ja><meta charset=utf-8><style>{CSS}</style><body>{body}</body></html>",
                encoding="utf-8",
            )
            pg.goto(html.resolve().as_uri())
            pg.wait_for_timeout(400)
            png = out / f"banner-{name}.png"
            pg.screenshot(path=str(png))
            devices(png, out / f"banner-{name}-devices.png", f"案 {name}")
            print("ok", name)
        br.close()


if __name__ == "__main__":
    main()

"""寝る前にコネるだけの簡単クラフト入門編 (gem-money) の部品。story-endgame4/kit.py の写し (札・判子・帯など) に、
この回の台本 (script-all.md の表 | 6-1 | z | 台詞 | ふりがな | 絵 |) を読む形と、ゲームの絵を使わない背景 (bg) を足した。
置いてよい所: x 40〜1880・y 40〜880 (字幕の帯は y 880 より下、左下の顔は x 340 まで・y 840 より下)。
"""

from __future__ import annotations

import base64
import re
from functools import cache
from pathlib import Path

from anim_kit import P, door
from anim_lib import Slide, at_word

HERE = Path(__file__).parent
_ROW = re.compile(r"^\| ((\d+)-\d+[a-z]?) \| ([zm]) \| (.+?) \| .+? \| (.*?) \|$")
GOLD, RED, GREEN, BLUE, PINK = "#ffd36b", "#e0503a", "#5fd068", "#7fb2ff", "#ff8fc8"


def script(ch: str) -> list[tuple[str, str, str, str]]:
    """script-all.md の表 → 章 ch の [(行の番号 6-7a, 話す人 z/m, 台詞, 絵の指示)] (台本の並びのまま)。"""
    out = []
    for ln in (HERE / ("short-script.md" if ch == "9" else "script-all.md")).read_text(encoding="utf-8").splitlines():  # 9 = ショート (12-28)
        m = _ROW.match(ln)
        if m and m.group(2) == ch:
            out.append((m.group(1), m.group(3), m.group(4), m.group(5)))
    return out


def slides_of(ch: str):  # noqa: ANN201
    """章 ch の台本から S(id, 見出し, 始めの行の番号, 終わりの行の番号, 部品を作る関数) を返す (番号は "6-10" の形)。"""
    rows = script(ch)
    ids = [r[0] for r in rows]

    def S(sid: str, head: str, a: str, b: str, build, tail: float = 0.1, cont: bool = False) -> Slide:  # noqa: ANN001, N802
        """cont = 前の絵と同じ画面の続き。頭 (t=0) から出ている部品を、消えて出直さず出たままにする (オーナー 12-28「ちらつき」)"""
        ls = [(w, txt, what) for _, w, txt, what in rows[ids.index(a): ids.index(b) + 1]]
        parts = build(lambda L, word, lead=0.0: at_word(sid, L, ls[L][1], word, lead))
        if cont:
            parts = [still(x) for x in parts]
        return Slide(sid, "", head, ls, parts, tail=tail)

    return S


_HEAD0 = re.compile(r'^(<div class="abs[^>]*?)data-fx="[^"]*"([^>]*?data-t="0(?:\.0+)?")')


def still(part: str) -> str:
    """頭 (t=0) から出る部品を、出す動き無しで初めから出ている形にする"""
    return _HEAD0.sub(r'\1data-fx="none"\2', part, count=1)


def box(text: str, x: int, y: int, w: int, color: str = GOLD, size: int = 48, sub: str = "", **kw) -> str:
    """字の札 (枠つき)。sub = 下に小さい字。"""
    s = f'<div style="font-size:{int(size * .6)}px;color:#b8a888;margin-top:8px;font-weight:700">{sub}</div>' if sub else ""
    return P(f'<div class=serif style="width:{w}px;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(20,16,11,.88);'
             f'box-shadow:0 0 26px {color}66;padding:22px 18px;font-size:{size}px;font-weight:900;color:#f0e2bd;line-height:1.35">{text}{s}</div>',
             x, y, **kw)


def chip(text: str, x: int, y: int, color: str = GOLD, size: int = 44, fg: str = "#111", **kw) -> str:
    """色の札 (短い言葉)。"""
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{fg};background:{color};padding:8px 28px;border-radius:14px;'
             f'box-shadow:0 0 22px {color}99;white-space:nowrap">{text}</div>', x, y, **kw)


def big(text: str, x: int, y: int, w: int, size: int = 84, color: str = "#f0e2bd", **kw) -> str:
    """大きな字 (真ん中そろえ)。"""
    return P(f'<div class=serif style="width:{w}px;text-align:center;font-size:{size}px;font-weight:900;color:{color};line-height:1.3;'
             f'text-shadow:0 4px 0 #000,0 0 30px rgba(200,120,40,.45)">{text}</div>', x, y, **kw)


def quote(text: str, who: str, x: int, y: int, w: int, size: int = 50, **kw) -> str:
    """引用の札 (左に金の帯、下に誰の言葉か)。"""
    kw.setdefault("fx", "up")  # 後編: 大きくなる pop は隣の札・見出しに一瞬かぶるので下から出す
    return P(f'<div style="width:{w}px;border-left:12px solid {GOLD};background:rgba(30,24,14,.9);padding:26px 34px;box-shadow:0 0 30px #000">'
             f'<div class=serif style="font-size:{size}px;font-weight:900;color:#fff1c8;line-height:1.45">「{text}」</div>'
             f'<div style="font-size:30px;color:#b08d45;margin-top:14px;font-weight:700;text-align:right">{who}</div></div>', x, y, **kw)


def arrow(x: int, y: int, sym: str = "→", size: int = 96, color: str = RED, **kw) -> str:
    return P(f'<div style="font-size:{size}px;font-weight:900;color:{color};line-height:1;text-shadow:0 0 20px {color}aa;font-family:sans-serif">{sym}</div>',
             x, y, **kw)


def stamp(text: str, x: int, y: int, size: int = 54, color: str = RED, **kw) -> str:
    """判子 (その場で出る)。"""
    kw.setdefault("fx", "pop")
    kw.setdefault("se", "stamp")
    return P(f'<div class=serif style="display:inline-block;transform:rotate(-8deg);border:6px solid {color};color:{color};'
             f'font-size:{size}px;font-weight:900;padding:6px 26px;background:rgba(40,8,4,.75);box-shadow:0 0 30px {color}99;white-space:nowrap">'
             f'{text}</div>', x, y, **kw)


def xmark(x: int, y: int, size: int = 150, **kw) -> str:
    """大きな ✕ (札に打つ)。"""
    kw.setdefault("se", "miss")
    return P(f'<div style="font-size:{size}px;font-weight:900;color:#e03a2a;line-height:1;text-shadow:0 0 30px #8a1a10;font-family:sans-serif">✕</div>',
             x, y, **kw)


def band(color: str) -> str:
    """章の切り替わり: 章の色の帯が右から左へ横切る。"""
    return P(f'<div style="width:1920px;height:300px;background:linear-gradient(90deg,{color}00,{color} 15%,{color} 85%,{color}00);'
             f'box-shadow:0 0 80px {color}"></div>', 0, 330, t=0.0, fx="sweep", d=0.8, ok="章の帯 (横切って抜ける)")


def chdoor(n: str, title: str, sub: str, color: str, cast: list[tuple[str, str, str, str]] | None = None) -> list[str]:
    """章の扉。cast = この章の人物 [(絵 = png/poe2_<key>.png か npc-portraits の下の道、"" なら ？, 名前, 役 (<br> で 2 行), 色)]。
    cast は使わない (12-18 オーナー「B」で、この章の人物は扉の次の画面の頭に cast_strip で重ねる)。"""
    parts = [band(color), *door(n, title, sub, [])]
    x0 = 960 - (len(cast or []) * 430 - 30) // 2  # 真ん中にそろえる (4 人で x 115〜1805)
    for i, (img, name, role, c) in enumerate(cast or []):
        parts.append(cast_card(img, name, role, x0 + i * 430, 694, c, t=1.0 + i * 0.15))
    return parts


def cast_strip(cast: list[tuple[str, str, str, str]], y: int = 694, until: float = 3.2) -> list[str]:
    """この章の人物を、扉の後の最初の画面の頭に少しの間だけ重ねる (オーナー 12-18「B」: 扉を延ばすと声の無い間ができる
    「なんか、無音期間ない？」ので、扉は 1.5 秒のまま、並びは次の画面の 0.2〜3.2 秒)。"""
    x0 = 960 - (len(cast) * 430 - 30) // 2
    return [cast_card(img, name, role, x0 + i * 430, y, c, t=0.2 + i * 0.1, to=until, d=0.4, style="z-index:5")  # 場所の絵 (scene) より手前
            for i, (img, name, role, c) in enumerate(cast)]


def cast_card(img: str, name: str, role: str, x: int, y: int, color: str, **kw) -> str:
    """扉の下の人物の札 (顔・名前・役 2 行)。img が "" なら ？ の影絵。"""
    if img:
        src = img_uri(img if "/" in img else f"png/poe2_{img}.png")
        pic = f'<div style="width:108px;height:108px;border-radius:12px;flex:none;background:url({src}) center 20%/cover no-repeat"></div>'
    else:
        pic = (f'<div style="width:108px;height:108px;border-radius:12px;flex:none;display:flex;align-items:center;justify-content:center;'
               f'font-size:72px;font-weight:900;color:{color};background:radial-gradient(circle at 50% 40%,#2a1c34,#0e0a08);font-family:serif">？</div>')
    kw.setdefault("fx", "up")
    kw.setdefault("d", 0.5)
    return P(f'<div style="width:400px;height:136px;box-sizing:border-box;display:flex;gap:14px;align-items:center;border:4px solid {color};'
             f'border-radius:16px;background:rgba(14,11,8,.94);box-shadow:0 0 22px {color}55;padding:10px">{pic}'
             f'<div style="text-align:left"><div class=serif style="font-size:36px;font-weight:900;color:#ffe27a;line-height:1.15">{name}</div>'
             f'<div style="font-size:26px;color:#d8c8a4;font-weight:700;line-height:1.3;margin-top:4px">{role}</div></div></div>', x, y, **kw)


NPC = HERE.parents[4] / "data-cache" / "npc-portraits"
SHOTS = HERE.parents[4] / "video" / "cache" / "gem-money" / "shots"  # 天秤の本番の撮影 (shoot_vaal.py、git の外)


@cache
def shot_uri(name: str, box: tuple[int, int, int, int] | None = None) -> str:
    """天秤の撮影 (shots/<name>.png) を data URI に。box = (左, 上, 右, 下) で切り出す (vaal-full.png は 1920 x 縦長)"""
    import io  # noqa: PLC0415

    from PIL import Image  # noqa: PLC0415

    im = Image.open(SHOTS / f"{name}.png").convert("RGB")
    k = im.width / 1920  # 2 倍で撮った物 (12-28) も、box は 1 倍の画素で書いたまま使える
    if box:
        im = im.crop(tuple(round(v * k) for v in box))
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def shot(name: str, box: tuple[int, int, int, int], x: int, y: int, w: int, note: str = "この値段は例 (相場は毎日動く)", **kw) -> str:
    """天秤の画面の切り出しを幅 w で置く (枠つき)。note = 右下の小さい字 (ブラック 12-27「この値段は例」と分かる字を 1 つ)"""
    n = f'<div style="position:absolute;right:10px;bottom:6px;font-size:22px;font-weight:700;color:#d8c8a4;background:rgba(0,0,0,.7);padding:2px 10px;border-radius:6px">{note}</div>' if note else ""
    return P(f'<div style="position:relative;width:{w}px;border:3px solid #8a3a30;border-radius:10px;overflow:hidden;box-shadow:0 0 30px #000">'
             f'<img src="{shot_uri(name, box)}" style="display:block;width:{w}px">{n}</div>', x, y, **kw)


@cache
def img_uri(rel: str) -> str:
    """data-cache/npc-portraits/<rel> を data URI に (git の外の絵。撮る時に HTML へ埋める)。"""
    f = NPC / rel
    mime = "image/jpeg" if f.suffix == ".jpg" else "image/png"
    return f"data:{mime};base64," + base64.b64encode(f.read_bytes()).decode()


def scene(name: str, dim: float = 0.62) -> str:
    """場所の絵 (読み込み画面) を背景に敷く (動かない背景。部品ではないので重なりの見張りは見ない)。字が読めるよう暗くする。"""
    return (f'<div class=abs style="left:0;top:0;width:1920px;height:1080px;background:url({img_uri(f"video-endgame/{name}.jpg")}) center/cover;'
            f'box-shadow:inset 0 0 0 2000px rgba(8,6,5,{dim})"></div><div class=frame></div>')  # 枠は絵の上に描き直す


def face(key: str, name: str, desc: str, x: int, y: int, w: int = 360, h: int = 380, color: str = GOLD, file: str = "", fit: str = "center top/cover", **kw) -> str:
    """人物の札: 肖像 + 名前 + 一言 (小説の人物紹介の頁の形)。key = png/poe2_<key>.png (例 act_2_zarka)、file で別の絵。
    fit = 絵の置き方。肖像は枠の上にそろえて頭を切らない (本筋 12-22「画像が見切れてる」と同じ)。"""
    kw.setdefault("fx", "up")  # 後編: 大きくなる pop は隣の札・見出しに一瞬かぶるので下から出す
    src = img_uri(file or f"png/poe2_{key}.png")
    d = f'<div style="font-size:28px;color:#d8c8a4;font-weight:700;line-height:1.35;margin-top:6px">{desc}</div>' if desc else ""
    return P(f'<div style="width:{w}px;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(14,11,8,.92);'
             f'box-shadow:0 0 26px {color}55;padding:0 0 16px;overflow:hidden">'
             f'<div style="height:{h}px;background:url({src}) {fit} no-repeat,radial-gradient(circle at 50% 40%,#3a2c1c,#0e0a08)"></div>'
             f'<div class=serif style="font-size:40px;font-weight:900;color:#ffe27a;padding:10px 10px 0;line-height:1.2">{name}</div>{d}</div>', x, y, **kw)


def who_box(name: str, desc: str, x: int, y: int, w: int = 360, h: int = 380, color: str = "#9a6ad0", **kw) -> str:
    """肖像の無い人の札 (影絵 + ？)。"""
    kw.setdefault("fx", "up")  # 後編: 大きくなる pop は隣の札・見出しに一瞬かぶるので下から出す
    d = f'<div style="font-size:28px;color:#d8c8a4;font-weight:700;line-height:1.35;margin-top:6px">{desc}</div>' if desc else ""
    return P(f'<div style="width:{w}px;text-align:center;border:4px solid {color};border-radius:18px;background:rgba(14,11,8,.92);'
             f'box-shadow:0 0 26px {color}55;padding:0 0 16px;overflow:hidden">'
             f'<div style="height:{h}px;display:flex;align-items:center;justify-content:center;font-size:200px;font-weight:900;color:{color};'
             f'background:radial-gradient(circle at 50% 40%,#2a1c34,#0e0a08);font-family:serif">？</div>'
             f'<div class=serif style="font-size:40px;font-weight:900;color:#ffe27a;padding:10px 10px 0;line-height:1.2">{name}</div>{d}</div>', x, y, **kw)


def row(label: str, text: str, y: int, color: str, x: int = 680, w: int = 1080, **kw) -> str:
    """ボスの段の 1 行 (左に色の帯 + 小さい見出し + 字)。"""
    return P(f'<div style="width:{w}px;display:flex;gap:22px;align-items:center;background:rgba(20,16,11,.9);border-left:12px solid {color};'
             f'padding:16px 24px;border-radius:12px;box-shadow:0 0 22px #000"><div class=serif style="font-size:34px;font-weight:900;color:{color};'
             f'white-space:nowrap">{label}</div><div class=serif style="font-size:40px;font-weight:900;color:#f0e2bd;line-height:1.35">{text}</div></div>',
             x, y, **kw)


def boss(file: str, name: str, who: str, why: str, win: str, at: tuple[float, float, float], color: str = RED) -> list[str]:
    """ボスの段 (アクト 1 の形: 絵 → 誰か → なぜ戦う → 倒すと)。file = bosses/ の絵 (poe2wiki.net の切り抜き)。
    絵が無ければ影絵の札で代える。at = (誰か・なぜ・倒すと) の出る (行, 秒) を o の秒で。"""
    (lw, ow), (ly, oy), (ln, on) = at
    card = (face("", name, "ボス", 160, 250, w=440, h=380, file=file, color=color, L=0, o=1.0, se="plaque") if (NPC / file).exists()
            else who_box(name, "ボス", 160, 250, w=440, h=380, color=color, L=0, o=1.0, se="plaque"))
    return [card,
            row("誰？", who, 250, GOLD, L=lw, o=ow),
            row("なぜ戦う？", why, 460, RED, L=ly, o=oy),
            row("倒すと", win, 670, GREEN, L=ln, o=on)]


TEAL = "#38d6b0"  # ゲームの操作の話 (game) の色。物語の札 (金・赤・紫) と分ける


def game(text: str, x: int, y: int, w: int, size: int = 40, quote: str = "", head: str = "ゲームでは", **kw) -> str:
    """ゲームの操作の話の札 (プレイヤーがすること・クエストの目的の文・アトラス)。物語の札と色と見出しを分ける
    (12-21 オーナー「穢れを浄化することがどこでゲーム内で起こったことなのか分かりづらい　ゲームの進行と合わせて解説してくれ」)。
    quote = クエストの文 (札の中に「」で入れる)。"""
    kw.setdefault("fx", "up")
    q = (f'<div class=serif style="font-size:{int(size * .85)}px;font-weight:900;color:#c8fbec;line-height:1.4;margin-top:10px;'
         f'border-left:8px solid {TEAL};padding:4px 16px">「{quote}」<span style="font-size:24px;color:#7fcfb8;margin-left:12px">クエストの文</span></div>'
         if quote else "")
    t = f'<div class=serif style="font-size:{size}px;font-weight:900;color:#eafff8;line-height:1.35;margin-top:4px">{text}</div>' if text else ""
    return P(f'<div style="width:{w}px;box-sizing:border-box;border:4px solid {TEAL};border-radius:18px;background:rgba(6,38,32,.93);'
             f'box-shadow:0 0 26px {TEAL}55;padding:12px 26px 18px">'
             f'<div style="font-size:28px;font-weight:900;color:{TEAL};letter-spacing:2px">🎮 {head}</div>{t}{q}</div>', x, y, **kw)


def recap(text: str, **kw) -> str:
    """章の終わりの「ここまでのまとめ」の札。"""
    return P(f'<div style="width:1500px;text-align:center;border:4px solid {GOLD};border-radius:18px;background:rgba(20,16,11,.92);'
             f'box-shadow:0 0 30px {GOLD}66;padding:26px 30px"><div style="font-size:34px;color:{GOLD};font-weight:900;letter-spacing:4px">ここまでのまとめ</div>'
             f'<div class=serif style="font-size:52px;font-weight:900;color:#f0e2bd;line-height:1.4;margin-top:12px">{text}</div></div>',
             210, 280, se="plaque", fx="up", **kw)


__all__ = ["shot", "shot_uri", "P", "game", "TEAL", "row", "boss", "recap", "GOLD", "RED", "GREEN", "BLUE", "PINK", "slides_of", "box", "chip", "big", "quote", "arrow", "stamp", "xmark", "chdoor",
           "scene", "face", "who_box"]

"""章 1 装備が先・50 神の種 (1-1〜1-8b)。scenes.md の 章 1 (いつ始める・50 神の種・ゴールドも) と script-all.md の絵の欄に合わせる。

- 1-1〜1-3 大きな「①」と「いつ始める？」→ 装備の枠に ？ → 装備の更新が先・コネるは後 →「次の更新はしばらく先」→「コネ始め」の旗。
- 1-4〜1-6b 袋に 50 神 (神のオーブの絵) →「種」→ 素材へ出て売上で袋に戻る → 1 晩 20 回で約 17 神 → 2 晩で 34 神くらい・残り約 16 神 → 朝に売上が戻る。
  数は台本の数だけ (見本の値 = ある日の値段の例、の札を添える)。
- 1-7〜1-8b 袋の 50 神に ？ → 袋の横にゴールドの山 →「ゴールド 100 万くらい (目安)」「一気通貫」。
"""

from anim_kit import P, ic, ic_uri
from kit import BLUE, GOLD, GREEN, RED, big, box, chip, slides_of, stamp

S = slides_of("1")
DARK = "#3a3022"


def q(x: int, y: int, size: int = 200, color: str = BLUE, **kw) -> str:
    """大きな ？"""
    kw.setdefault("fx", "shake")
    kw.setdefault("se", "none")
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};line-height:1;text-shadow:0 0 30px {color}aa,0 6px 0 #000">？</div>', x, y, **kw)


def arr(x: int, y: int, sym: str = "→", color: str = GOLD, size: int = 100, **kw) -> str:
    kw.setdefault("se", "none")
    return P(f'<div style="font-size:{size}px;font-weight:900;color:{color};line-height:1;text-shadow:0 0 20px {color}aa;font-family:sans-serif">{sym}</div>', x, y, **kw)


def gear_slot(x: int, y: int, inner: str, color: str = GOLD, **kw) -> str:
    """装備の枠 (作り物の四角い枠 + 下に「装備」)"""
    return P(f'<div style="width:300px;text-align:center"><div style="width:300px;height:300px;border:4px solid {color};border-radius:14px;'
             f'background:radial-gradient(circle,#2a2216,#0d0b08);box-shadow:0 0 30px {color}55;display:flex;align-items:center;justify-content:center">{inner}</div>'
             f'<div class=serif style="font-size:40px;font-weight:900;color:#f0e2bd;margin-top:10px">装備</div></div>', x, y, **kw)


# ---- 1-1・1-2 いつ始める ----
S01 = S("1-01-when", "", "1-1", "1-2", lambda w: [
    big("①", 120, 110, 220, size=170, color=GOLD, t=0.1, se="head"),
    big("いつ始める？", 340, 150, 880, size=100, t=0.3, fx="up"),
    gear_slot(1420, 110, '<div class=serif style="font-size:200px;font-weight:900;color:#7fb2ff;line-height:1">？</div>', BLUE, L=0, o=w(0, "装備", -0.2)),
    chip("個人的な意見として", 200, 450, DARK, fg="#ffe27a", size=36, L=1, o=w(1, "個人的な", -0.1)),
    box("装備の更新", 200, 550, 620, GREEN, size=64, sub="先", L=1, o=w(1, "先に装備", -0.1), se="plaque"),
    arr(880, 590, L=1, o=w(1, "おすすめ", -0.2)),
    box("コネる", 1020, 580, 420, "#8a8478", size=50, sub="後ろ", L=1, o=w(1, "おすすめ", 0.0)),
    chip("コネるお金が 残らない", 1020, 790, RED, fg="#fff", size=36, L=1, o=w(1, "コネるお金", -0.2)),
])

# ---- 1-3 コネ始めどき ----
FLAG = ('<svg width="200" height="240" viewBox="0 0 100 120"><rect x="10" y="4" width="8" height="114" rx="3" fill="#c9a95a"/>'
        '<path d="M18 8 L92 22 L18 52 Z" fill="#5fd068" stroke="#1a3a1c" stroke-width="3"/></svg>')
S02 = S("1-03-start", "", "1-3", "1-3", lambda w: [
    gear_slot(130, 140, f'<div style="font-size:150px;font-weight:900;color:{GREEN};line-height:1">✓</div>', GREEN, L=0, o=w(0, "落ち着いて", -0.3)),
    chip("装備が落ち着いた", 100, 560, GREEN, size=40, L=0, o=w(0, "落ち着いて", 0.0)),
    box("次の更新は<br>しばらく先", 560, 200, 560, BLUE, size=60, L=0, o=w(0, "次の更新", -0.1)),
    arr(1160, 270, L=0, o=w(0, "感じたら", -0.2)),
    P(FLAG, 1320, 140, L=0, o=w(0, "コネ始め", -0.3), fx="down", se="none"),
    chip("コネ始め", 1540, 220, GREEN, size=56, L=0, o=w(0, "コネ始め", -0.1)),
    box("装備を後回しにしてまで コネない", 560, 620, 1140, GOLD, size=52, L=0, o=w(0, "後回し", -0.2), se="plaque"),
])

# ---- 袋 (50 神) とゴールド ----
BX, BY = 120, 200
BAG = ('<svg width="300" height="300" viewBox="0 0 100 100"><path d="M36 14 Q50 4 64 14 L60 24 Q78 34 84 60 Q90 92 50 94 Q10 92 16 60 Q22 34 40 24 Z" '
       'fill="#6a4a26" stroke="#2a1608" stroke-width="3"/><path d="M38 24 Q50 30 62 24" fill="none" stroke="#c9a95a" stroke-width="4"/></svg>')


def bag(**kw) -> str:
    """種の袋 (自作の SVG) の中に神のオーブの絵"""
    return P(f'<div style="position:relative;width:300px;height:300px">{BAG}'
             f'<img src="{ic_uri("divine")}" style="position:absolute;left:95px;top:120px;width:110px;height:110px"></div>', BX, BY, **kw)


def bag_num(text: str, color: str = GOLD, size: int = 64, **kw) -> str:
    """袋の下の数 (袋の中身)"""
    kw.setdefault("se", "none")
    return P(f'<div class=serif style="width:300px;text-align:center;font-size:{size}px;font-weight:900;color:{color};white-space:nowrap;text-shadow:0 4px 0 #000">{text}</div>', BX, BY + 310, **kw)


def coins(size: int = 380) -> str:
    """ゴールドの山 (自作の SVG、金貨を積んだ形)"""
    cs = ""
    for row, n in enumerate([5, 4, 3, 2, 1]):
        for i in range(n):
            cx = 20 + row * 8 + i * 16
            cy = 86 - row * 12
            cs += (f'<ellipse cx="{cx}" cy="{cy}" rx="9" ry="5" fill="#d4a640" stroke="#6a4a10" stroke-width="1.5"/>'
                   f'<ellipse cx="{cx}" cy="{cy - 1.5}" rx="6" ry="3" fill="#ffe9a0" opacity=".7"/>')
    return f'<svg width="{size}" height="{size * 0.8:.0f}" viewBox="0 0 110 96" style="filter:drop-shadow(0 0 22px rgba(255,200,90,.55))">{cs}</svg>'


MATS = ["gem_uncut_skill", "gemcutter", "jeweller_perfect", "vaal"]

# ---- 1-4・1-5 50 神の種 ----
S03 = S("1-04-seed", "", "1-4", "1-5", lambda w: [
    bag(L=0, o=w(0, "ファーム", -0.2), fx="pop", se="none"),
    bag_num("50 神", L=0, o=w(0, "50 神", -0.1), fx="up"),
    stamp("種", BX + 90, BY + 430, size=60, color=GOLD, L=0, o=w(0, "種にする", -0.1)),
    arr(500, 270, L=0, o=w(0, "素材を買う", -0.3)),
    *[ic(k, 130, 660 + i * 160, 240, L=0, o=w(0, "素材を買う", -0.1) + 0.12 * i, fx="pop", d=0.4, se="none") for i, k in enumerate(MATS)],
    chip("種 ＝ コネる素材を 買うお金", 660, 410, GOLD, size=40, L=0, o=w(0, "素材を買う", 0.1)),
    arr(500, 520, "←", GREEN, L=0, o=w(0, "売上で", -0.2)),
    chip("売上で 50 神に戻す", 660, 540, GREEN, size=44, L=0, o=w(0, "売上で", 0.0)),
    box("増えた分だけで 遊ぶ", 660, 680, 760, GREEN, size=52, L=0, o=w(0, "増えた分", -0.1), se="plaque"),
    q(1560, 560, L=1, o=0.1),
])

# ---- 1-6 1 晩 20 回で約 17 神 ----


def night(label: str, cost: str, x: int, y: int, **kw) -> str:
    """夜の費用の札 (月 + 夜 n + −神)"""
    return P(f'<div style="width:620px;display:flex;align-items:center;gap:24px;border:4px solid {RED};border-radius:16px;background:rgba(40,12,8,.9);'
             f'box-shadow:0 0 22px {RED}55;padding:14px 26px"><div style="width:70px;height:70px;border-radius:50%;box-shadow:14px 9px 0 0 #ffe9a8;transform:translate(-14px,-9px)"></div>'
             f'<div class=serif style="font-size:44px;font-weight:900;color:#f0e2bd">{label}</div>'
             f'<div class=serif style="margin-left:auto;font-size:52px;font-weight:900;color:#ff8a7a">{cost}</div></div>', x, y, **kw)


EXAMPLE = "見本の値 ＝ ある日の値段の例"
S04 = S("1-06-cost", "", "1-6", "1-6", lambda w: [
    bag(t=0.0, fx="fade", d=0.3, se="none"),
    bag_num("50 神", t=0.0, fx="fade", d=0.3),
    chip("売上が戻るのは 1 日くらい後", 560, 170, BLUE, size=40, L=0, o=0.1),
    box("1 晩 20 回", 560, 290, 520, GOLD, size=60, L=0, o=w(0, "1 晩 20 回", -0.1), se="plaque"),
    arr(450, 520, "←", RED, size=80, L=0, o=w(0, "素材代", -0.3)),
    night("夜 1 の素材代", "およそ 17 神", 560, 500, L=0, o=w(0, "およそ 17 神", -0.4), fx="up"),
    chip(EXAMPLE, 560, 680, DARK, fg="#ffe27a", size=40, L=0, o=w(0, "ある日の値段", -0.2)),
])

# ---- 1-6a・1-6b 2 晩続けたら ----
S05 = S("1-06b-two", "", "1-6a", "1-6b", lambda w: [
    bag(t=0.0, fx="fade", d=0.3, se="none"),
    bag_num("50 神", t=0.0, fx="fade", d=0.3, out_L=1, out_o=w(1, "34 神", 0.2)),
    chip("2 晩 続けたら？", 560, 150, BLUE, size=48, L=0, o=0.1),
    q(1000, 110, size=150, L=0, o=0.3, out_L=1, out_o=0.0),
    night("夜 1", "−17 神", 560, 260, L=1, o=w(1, "次の晩", -0.4), fx="up"),
    night("夜 2", "−17 神", 560, 400, L=1, o=w(1, "次の晩", 0.1), fx="up"),
    chip("2 晩で 34 神くらい 先に出ていく", 560, 550, RED, fg="#fff", size=40, L=1, o=w(1, "34 神", -0.2)),
    bag_num("残り約 16 神", GREEN, size=42, L=1, o=w(1, "34 神", 0.3), fx="pop"),
    chip("50 神あれば 足りる", BX, BY + 430, GREEN, size=36, L=1, o=w(1, "足りる", -0.4)),
    P('<div style="width:130px;height:130px;border-radius:50%;background:radial-gradient(circle,#fff6c8,#ffb347 60%,#ff8a2a);box-shadow:0 0 50px #ffb347"></div>',
      1340, 250, L=1, o=w(1, "50 神あれば", -0.2), fx="fade", se="none"),
    chip("朝 売上が戻る", 1270, 410, GREEN, size=40, L=1, o=w(1, "50 神あれば", 0.0)),
    box("この動画の数字 ＝ ある日の値段の例", 640, 670, 1180, GOLD, size=46, L=1, o=w(1, "この動画の数字", -0.1), se="plaque"),
])

# ---- 1-7・1-8 ゴールドも ----
S06 = S("1-07-gold", "", "1-7", "1-8", lambda w: [
    bag(t=0.0, fx="fade", d=0.3, se="none"),
    bag_num("50 神", t=0.0, fx="fade", d=0.3),
    q(470, 160, size=170, L=0, o=w(0, "50 神", 0.0), out_L=1, out_o=0.0),
    P(coins(400), 640, 250, L=1, o=w(1, "ゴールドも", -0.2), fx="fade", se="none"),
    chip("ゴールド", 760, 620, GOLD, size=52, L=1, o=w(1, "ゴールドも", 0.0)),
    box("コネる時は<br>ゴールドもたくさん使う", 1140, 220, 680, GOLD, size=48, L=1, o=w(1, "たくさん", -0.4)),
    chip("余裕を持って 用意", 1200, 520, GREEN, size=48, L=1, o=w(1, "余裕", -0.1)),
])

# ---- 1-8a・1-8b 100 万くらい ----
S07 = S("1-08-gold100", "", "1-8a", "1-8b", lambda w: [
    P(coins(380), 110, 260, t=0.0, fx="fade", d=0.3, se="none"),
    chip("どれくらい？", 640, 160, BLUE, size=48, L=0, o=0.1, out_L=1, out_o=0.0),
    box("ゴールド 100 万くらい", 620, 150, 900, GOLD, size=68, sub="個人的な目安", L=1, o=w(1, "100 万", -0.2), se="plaque"),
    chip("途中で止まらず 最後まで", 660, 470, GREEN, size=48, L=1, o=w(1, "途中で", -0.1)),
    stamp("一気通貫", 820, 620, size=80, color=GOLD, L=1, o=w(1, "一気に", -0.1)),
])

SLIDES = [S01, S02, S03, S04, S05, S06, S07]

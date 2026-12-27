"""章 4 忍者でジェムを選ぶ (4-1〜4-8)。scenes.md の 4 行 (忍者・トレード・プラスの物だけ・売れるまで)。

- 4-2 の poe.ninja はサイトの名前の字だけ (サイトの絵や画面は使わない・外から取らない)。人気のスキルは人の影の図で見せる。
- トレードの画面は写さない。探す条件と出品の行はここで描いた札 (右下に「説明用の絵」)。
- 4-5・4-7 は天秤の本番の撮影 (章 3 と同じ道の一覧) にプラス (緑)・マイナス (赤) の枠を重ねる。右下に「この値段は例」(kit.shot)。
"""

from __future__ import annotations

from anim_kit import P, ic, ic_uri
from kit import GOLD, GREEN, RED, big, box, chip, shot, slides_of, xmark
from shots import ROUTE_COLS, ROUTE_ROWS, Grid, note
from slides_3 import FULL, ROUTE_BOX, ROW2, RW, RX, RY, ask, row_glow  # noqa: F401

G4 = Grid(ROUTE_COLS, ROUTE_ROWS, x=RX, y=140, scale=2.4)

S = slides_of("4")
GEM = "SkillGemSpark_gem"  # 例のジェム (天秤の撮影と同じスパーク)
GEMS = ["SkillGemSpark_gem", "SkillGemFireball_gem", "SkillGemIceNova_gem", "SkillGemLightningArrow_gem", "SkillGemBoneshatter_gem", "SkillGemRaiseZombie_gem"]
ROW1 = (24, 189, 1431, 219)  # 道の一覧の 1 行目 (ROUTE_BOX の中の画素)
ROW3 = (24, 262, 1431, 294)  # 3 行目 (−3.22 カオス)
MOCK = '<div style="position:absolute;right:10px;bottom:6px;font-size:22px;font-weight:700;color:#d8c8a4">説明用の絵</div>'


def head4(**kw) -> str:
    kw = {"t": 0.0, **kw} if "L" not in kw else kw
    return chip("④ ジェムの選び方", 60, 50, "#3a3022", fg="#ffe27a", size=30, fx="fade", d=0.3, se="none", **kw)


def person(color: str = "#b8a888") -> str:
    """人の影 (自作の SVG)"""
    return (f'<svg width="90" height="100" viewBox="0 0 90 100"><circle cx="45" cy="24" r="20" fill="{color}"/>'
            f'<path d="M8 100 Q10 52 45 50 Q80 52 82 100 Z" fill="{color}"/></svg>')


S1_PICK = S("4-01-pick", "", "4-1", "4-3", lambda w: [
    # 4-1 大きな「④」と題 → ジェムが何個も並んで「？」
    big("④", 0, 60, 1920, size=220, color="#c9a95a", t=0.0, fx="fade", d=0.4, out_L=1, out_o=0.0, se="chapter"),
    big("ジェムの選び方", 0, 380, 1920, size=100, t=0.2, fx="fade", d=0.5, out_L=1, out_o=0.0, se="none"),
    *[ic(k, 130, 420 + i * 170, 600, t=0.4 + 0.1 * i, fx="up", d=0.4, out_L=1, out_o=0.0, se="none") for i, k in enumerate(GEMS)],
    big("？", 1460, 560, 220, size=180, color=GOLD, L=0, o=w(0, "いいのだ", -0.2), out_L=1, out_o=0.0, se="none"),
    # 4-2 選び方 3 つ → 1 つ目 poe.ninja = 忍者 (サイトの名前の字だけ)
    head4(L=1, o=0.1),
    chip("1 poe.ninja", 60, 150, GOLD, size=40, L=1, o=w(1, "3 つの順番")),
    chip("2 トレード", 60, 250, "#5a4e38", fg="#f0e2bd", size=40, L=1, o=w(1, "3 つの順番", 0.2)),
    chip("3 天秤", 60, 350, "#5a4e38", fg="#f0e2bd", size=40, L=1, o=w(1, "3 つの順番", 0.4)),
    box("poe.ninja ＝ 忍者", 700, 140, 1100, size=60, sub="サイトの名前", L=1, o=w(1, "poe.ninja", 0.1), fx="up"),
    chip("ビルドの一覧 → よく使われているスキル", 700, 350, "#2a3b5c", fg="#cfe0ff", size=38, L=1, o=w(1, "ビルドの一覧")),
    # 4-3 人気のスキルの札に人の影が集まる
    P(f'<div style="width:360px;height:330px;border:4px solid {GOLD};border-radius:18px;background:rgba(20,16,11,.92);box-shadow:0 0 30px {GOLD}66;'
      f'display:flex;flex-direction:column;align-items:center;justify-content:center"><img src="{ic_uri(GEM)}" style="width:170px;height:170px">'
      f'<div class=serif style="font-size:44px;font-weight:900;color:#ffe27a;margin-top:10px">人気のスキル</div>'
      f'<div style="font-size:22px;color:#b8a888;font-weight:700">(絵は例)</div></div>',
      700, 470, L=2, o=w(2, "使う人が多い", -0.3), fx="up", se="plaque"),
    *[P(person(), 1110 + c * 150, 480 + r * 120, L=2, o=w(2, "使う人が多い", 0.2) + 0.12 * (r * 5 + c), fx="right", d=0.5, se="none")
      for r in range(3) for c in range(5)],
    chip("欲しい人も多い → 売れ残りにくい", 60, 470, GREEN, size=32, L=2, o=w(2, "売れ残りにくい", -0.3)),
    box("もうけは大きくないけど<br>大きく負けにくい", 60, 580, 590, size=40, sub="個人的な意見", L=2, o=w(2, "個人的な意見"), fx="up"),
])

CONDS = [("レベル", "21", "レベル 21"), ("品質", "20%", "品質 20%"), ("コラプト", "コラプト済", "コラプト済"), ("ソケット", "5", "5 ソケット")]


def listing(i: int, **kw) -> str:
    """出品の行 (トレードの画面は写さない。ここで描いた札)"""
    return P(f'<div style="width:880px;height:84px;display:flex;align-items:center;gap:18px;border:2px solid #6b5a3a;border-radius:10px;'
             f'background:rgba(16,13,9,.94);padding:0 20px"><img src="{ic_uri(GEM)}" style="width:60px;height:60px">'
             f'<div class=serif style="font-size:32px;font-weight:900;color:#9fd8ff">スパーク</div>'
             f'<div style="font-size:24px;font-weight:700;color:#d8c8a4">レベル 21・品質 20%・コラプト済・5 ソケット</div>'
             f'<div style="margin-left:auto;font-size:26px;font-weight:900;color:{GREEN}">値段あり</div></div>',
             940, 220 + i * 100, fx="fade", d=0.4, se="none", **kw)


S2_TRADE = S("4-04-trade", "", "4-4", "4-4b", lambda w: [
    head4(),
    # 4-4 探す条件の札 (4 つが順に入る) → 出品の行が並ぶ
    P(f'<div style="position:relative;width:760px;height:500px;border:3px solid #8a7a5a;border-radius:14px;background:rgba(10,8,6,.94);box-shadow:0 0 30px #000">'
      f'<div class=serif style="height:70px;line-height:70px;text-align:center;font-size:36px;font-weight:900;color:#e8d29a;'
      f'background:linear-gradient(#3a2f18,#1d170c);border-bottom:2px solid #6b5a3a">トレードで探す条件</div>{MOCK}</div>',
      100, 140, L=0, o=w(0, "トレード", -0.3), fx="up", se="plaque"),
    *[P(f'<div style="width:700px;height:60px;display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #3a3226;padding:0 12px">'
        f'<span style="font-size:30px;font-weight:700;color:#9a9080">{k}</span><span style="font-size:36px;font-weight:900;color:#f0e2bd">{v}</span></div>',
        130, 240 + i * 80, L=0, o=w(0, word, -0.1), fx="left", d=0.35, se="none", ok="探す条件の札の中の行")
      for i, (k, v, word) in enumerate(CONDS)],
    chip("出品", 940, 140, "#5a4e38", fg="#f0e2bd", size=34, L=0, o=w(0, "出品", -0.2), fx="fade", d=0.3, se="none"),
    *[listing(i, L=0, o=w(0, "出品", 0.1) + 0.2 * i) for i in range(4)],
    chip("出品がいくつも ＋ 値段が付いている", 940, 640, GREEN, size=36, L=0, o=w(0, "値段が付いている")),
    # 4-4a 出品 0 の札 → 4-4b ✕
    box("出品 0", 380, 690, 440, size=52, sub="別のジェムの例", color=RED, L=1, o=w(1, "出品が無い", -0.2), fx="fade", d=0.4),
    xmark(525, 670, size=150, L=2, o=w(2, "外す", -0.4), fx="fade", d=0.3, ok="札に打つ ✕"),
    chip("売れない → 外す", 940, 740, RED, fg="#fff", size=40, L=2, o=w(2, "外す")),
])

S3_PLUS = S("4-05-plus", "", "4-5", "4-7", lambda w: [
    head4(),
    chip("3 天秤", 1600, 50, GOLD, size=30, t=0.0, fx="fade", d=0.3, se="none"),
    G4.html(L=0, o=w(0, "天秤に", -0.3)),
    note(1100, 56, L=0, o=w(0, "天秤に", -0.3)),
    # 4-5 プラスは緑・マイナスは赤 (道の一覧を大きく、ブラック 12-28 ②)
    G4.glow(r=(0, 0), color=GREEN, L=0, o=w(0, "プラス", -0.1), fx="fade", d=0.3),
    G4.glow(r=(1, 1), color=GREEN, L=0, o=w(0, "プラス", 0.0), fx="fade", d=0.3, pulse=True),
    G4.glow(r=(2, 2), color=RED, L=0, o=w(0, "マイナス", -0.2), fx="fade", d=0.3),
    chip("今日の道がプラス → コネる", RX, 470, GREEN, size=38, L=0, o=w(0, "プラスになる物だけ")),
    chip("人気でも レベル 21 が安いと マイナス", 670, 470, RED, fg="#fff", size=38, L=0, o=w(0, "マイナス"), fx="fade", d=0.3),
    ask(1580, 540, L=1, o=0.1, fx="pop", out_L=2, out_o=0.0, se="none"),
    # 4-7 仕上げの原石 (レベル 20) より少しでも高く (見本の値の例) → 天秤で見る
    box(f'<img src="{ic_uri("gem_uncut_skill")}" style="width:64px;height:64px;vertical-align:middle;margin-right:14px">仕上げの原石 (レベル 20) より 少しでも高く',
        RX, 640, 1160, size=40, sub="レベル 21 の売値の目安 (約 4 神)・見本の値の例", L=2, o=w(2, "仕上げの原石", -0.2), fx="fade", d=0.4),
    chip("目安は天秤で見る", 1340, 680, GOLD, size=40, L=2, o=w(2, "天秤で見る")),
])


def moon_sun() -> str:
    """夜 → 朝 (自作の SVG: 三日月 → 矢印 → 日)"""
    return ('<svg width="420" height="140" viewBox="0 0 420 140"><path d="M90 20 A50 50 0 1 0 120 110 A40 40 0 1 1 90 20 Z" fill="#cfd8ff"/>'
            '<path d="M160 70 H250 M230 50 L254 70 L230 90" stroke="#ffd36b" stroke-width="10" fill="none" stroke-linecap="round"/>'
            '<circle cx="340" cy="70" r="36" fill="#ffd36b"/>'
            + "".join(f'<line x1="{340 + 46 * c:.0f}" y1="{70 + 46 * s:.0f}" x2="{340 + 62 * c:.0f}" y2="{70 + 62 * s:.0f}" stroke="#ffd36b" stroke-width="7" stroke-linecap="round"/>'
                      for c, s in ((1, 0), (-1, 0), (0, 1), (0, -1), (.7, .7), (-.7, .7), (.7, -.7), (-.7, -.7)))
            + '</svg>')


S4_SELL = S("4-08-sell", "", "4-8", "4-8", lambda w: [
    head4(),
    ic(GEM, 150, 300, 170, t=0.1, fx="pop", d=0.4, se="none"),
    P(moon_sun(), 520, 175, t=0.2, fx="wipe", d=0.8, se="none"),
    box("約 1 日", 1020, 150, 640, size=72, sub="個人的な感覚", L=0, o=w(0, "1 日くらい", -0.2), fx="up"),
    chip("ジェムと値段しだい ＝ 必ず売れるわけじゃない", 300, 450, "#5a4e38", fg="#f0e2bd", size=40, L=0, o=w(0, "必ず売れる", -0.2)),
    chip("売れない時は 値段を見直す", 300, 600, GOLD, size=60, L=0, o=w(0, "値段を見直して", -0.2), se="plaque"),
])

SLIDES = [S1_PICK, S2_TRADE, S3_PLUS, S4_SELL]

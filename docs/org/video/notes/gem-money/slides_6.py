"""章 6 実践編の見本 (ブラック 12-27「実践編 (章 6) の絵を付けた短い見本 (30〜60 秒)」)。6-10〜6-17 = jissen-scenes.md の S6〜S10b。
55 個を段ごとにまとめてコネる: 品質 20% → 5 ソケット → ヴァール → 3 つの箱 (+1 × 6・23% × 0・失敗品 × 49) → 仕上げで 21。
画面は説明用に作った物 (本物のゲームの画面ではない、6-1 の言葉どおり)。アイコンは手元の PoE2 から取り出した物 (video/assets/icons_hd)。
"""

from kit import BLUE, GOLD, GREEN, P, RED, box, chip, slides_of
from anim_kit import ic

S = slides_of("6")
GRAY = "#8a8478"
COLS, ROWS, CELL, SZ, X0, Y0 = 11, 5, 96, 72, 110, 270  # 55 個のマス (x 110〜1142・y 270〜726)
GEM = "SkillGemSpark_gem"  # スキルジェムの見本の絵 (どのジェムでも同じ流れ)


def cells():
    for i in range(COLS * ROWS):
        yield i, X0 + (i % COLS) * CELL, Y0 + (i // COLS) * CELL


def grid(key: str, **kw) -> list[str]:
    return [ic(key, SZ, x, y, **kw) for _, x, y in cells()]


S6_GEMS = S("6-10-gems", "55 個を 段ごとにまとめて", "6-10", "6-10", lambda w: [
    # 原石 55 個が波で並ぶ → 「ジェムに変えて」でスキルジェムに変わる → 「品質」でプリズムと 0% → 20%
    *[ic("gem_uncut_skill", SZ, x, y, L=0, o=0.05 * (i % COLS) + 0.03 * (i // COLS), fx="pop", d=0.4, se="none" if i else None,
         out_L=0, out_o=w(0, "ジェムに変えて", -0.1)) for i, x, y in cells()],
    *[ic(GEM, SZ, x, y, L=0, o=w(0, "ジェムに変えて", 0.1) + 0.02 * i, fx="zoom", d=0.4, se="none" if i else None,
         ok="原石と入れ替わる (同じマス)") for i, x, y in cells()],
    chip("原石 55 個 → スキルジェム", 1250, 280, GOLD, size=40, L=0, o=w(0, "55 個")),
    ic("gemcutter", 150, 1250, 420, L=0, o=w(0, "品質", -0.2)),
    chip("× 220", 1430, 470, GREEN, size=48, L=0, o=w(0, "品質")),
    chip("品質 0%", 1250, 640, GRAY, fg="#fff", size=52, L=0, o=w(0, "品質"), out_L=0, out_o=w(0, "20%", -0.1)),
    chip("品質 20%", 1250, 640, GREEN, size=52, L=0, o=w(0, "20%"), ok="0% と入れ替わる"),
])

S7_SOCKET = S("6-11-orbs", "全部に打つ", "6-11", "6-12", lambda w: [
    *grid(GEM, t=0.0, fx="fade", d=0.3, se="none"),
    # 6-11 宝飾職人のオーブ (完全) → ソケットの点が 5 つ
    ic("jeweller_perfect", 150, 1250, 270, L=0, o=w(0, "宝飾職人")),
    *[P(f'<div style="width:46px;height:46px;border-radius:50%;border:5px solid {GOLD};background:radial-gradient(circle,#fff6c8,#b8893a);'
        f'box-shadow:0 0 18px {GOLD}"></div>', 1430 + k * 66, 320, L=0, o=w(0, "ソケット", 0.1) + 0.15 * k, se="none" if k else None)
      for k in range(5)],
    chip("55 個ぜんぶ 5 ソケット", 1250, 450, GOLD, size=40, L=0, o=w(0, "5 個に")),
    # 6-12 ヴァールオーブを左から右へ流れ作業 (赤く光る幕が列ごとに)
    ic("vaal", 150, 1250, 560, L=1, o=w(1, "ヴァール", -0.2)),
    *[P(f'<div style="width:{CELL - 6}px;height:{ROWS * CELL - 6}px;border-radius:14px;background:rgba(224,60,40,.38);box-shadow:0 0 26px #e0503a"></div>',
        X0 - 12 + c * CELL, Y0 - 12, L=1, o=w(1, "ヴァール") + 0.12 * c, fx="fade", d=0.3, se="none", ok="ジェムを赤く光らせる幕")
      for c in range(COLS)],
    chip("1 → 55 回", 1430, 610, RED, fg="#fff", size=48, L=1, o=w(1, "ヴァール", 1.2)),
])

S9_BOXES = S("6-13-boxes", "まとめて確認", "6-13", "6-14", lambda w: [
    box("レベル +1", 100, 250, 520, color=GREEN, size=48, sub="当たり", L=0, o=w(0, "レベル +1")),
    *[ic(GEM, 64, 140 + (k % 3) * 150, 470 + (k // 3) * 100, L=0, o=w(0, "6 個", -0.3) + 0.08 * k, fx="pop", d=0.5, se="none" if k else None)
      for k in range(6)],
    chip("× 6", 250, 700, GREEN, size=56, L=0, o=w(0, "6 個")),
    box("品質 23%", 700, 250, 520, color=BLUE, size=48, sub="当たり", L=1, o=w(1, "品質 23%", -0.2)),
    chip("× 0", 860, 500, BLUE, size=56, L=1, o=w(1, "出なかった", -0.3), fx="shake"),
    chip("平均 0.6 個 (推定)", 780, 640, "#2a3b5c", fg="#cfe0ff", size=36, L=1, o=w(1, "平均")),
    box("失敗品", 1300, 250, 520, color=GRAY, size=48, sub="外れ", L=0, o=w(0, "失敗品", -0.2)),
    *[ic(GEM, 40, 1320 + (k % 10) * 50, 460 + (k // 10) * 50, L=0, o=w(0, "49 個", -0.4) + 0.01 * k, fx="fade", d=0.3, se="none",
         style="filter:grayscale(1) brightness(.6)") for k in range(49)],
    chip("× 49", 1480, 730, GRAY, fg="#fff", size=56, L=0, o=w(0, "49 個")),
])

S10_FINISH = S("6-15-finish", "主役は レベル +1 の 6 個", "6-15", "6-17", lambda w: [
    chip("品質 23% は この例では 0 個", 600, 770, BLUE, size=40, L=0, o=0.2),
    # 6-15・6-16 品質 23% の影 (出たら結晶) が出て薄れる → 6 個が光る
    box("もし品質 23% が出たら → 結晶", 160, 250, 1100, color=GOLD, size=44, sub="品質 23% は 92 回に 1 回・結晶の当たりは 4 回に 1 回 (推定)",
        L=1, o=w(1, "出たら"), out_L=1, out_o=w(1, "今回の主役", -0.2)),
    ic("crystallised_corruption", 150, 1360, 250, L=1, o=w(1, "結晶", -0.2), out_L=1, out_o=w(1, "今回の主役", -0.2)),
    *[ic(GEM, 110, 160 + k * 180, 300, L=1, o=w(1, "6 個", -0.3) + 0.06 * k, fx="up", pulse=True, se="none" if k else None) for k in range(6)],
    # 6-17 仕上げ: 6 個にだけレベル 20 の原石 → 21
    *[ic("gem_uncut_skill", 90, 170 + k * 180, 480, L=2, o=w(2, "レベル 20 の原石") + 0.12 * k, fx="up", d=0.5, se="none" if k else None)
      for k in range(6)],
    *[chip("21", 175 + k * 180, 610, GREEN, size=52, L=2, o=w(2, "レベル 21", -0.2) + 0.08 * k, se="none" if k else None) for k in range(6)],
    chip("レベル 20 + 1 ＝ 21", 1300, 480, GREEN, size=48, L=2, o=w(2, "+1 が付いて")),
    chip("能力値が足りる装備で", 1300, 620, "#3a3022", fg="#ffe27a", size=40, L=2, o=w(2, "能力値")),
])

SLIDES = [S6_GEMS, S7_SOCKET, S9_BOXES, S10_FINISH]

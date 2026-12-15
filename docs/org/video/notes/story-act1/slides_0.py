"""章 0 導入 (script-ch0.md、10 行)。題字 → 今日の見方 (人物紹介の形) → 一言のあらすじ → 謎。"""

from kit import GOLD, GREEN, PINK, P, big, box, chip, face, scene, slides_of

S = slides_of("0")

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#e0503a;margin-top:10px">アクト 1「オガム」</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("village", dim=0.7),
    P(TITLE, 0, 220, 1920, L=0, o=0.1, fx="down", d=0.8, se="title")])

S0_HOW = S("0-02-how", "今日の見方", 3, 5, lambda w: [
    chip("中学生でも分かる言葉で、最初から順番に", 480, 250, GOLD, size=44, L=0, o=1.0),
    *[face(k, n, "", 255 + i * 290, 360, w=250, h=250, L=1, o=w(1, "顔", -0.3) + i * 0.15)
      for i, (k, n) in enumerate([("ironcount", "伯爵"), ("rendly", "レンリー"), ("una", "ウーナ"), ("finn", "フィン"), ("hoodedone", "？")])],
    chip("小説の「登場人物のページ」の形", 590, 720, PINK, size=44, L=2, o=w(2, "小説", -0.2))])

S0_PLOT = S("0-03-plot", "一言で言うと", 6, 8, lambda w: [
    box("悪い伯爵が、危ない「種」を奪った<br>→ 国じゅうが病気に<br>→ 主人公が止めに行く", 260, 270, 1400, color=GOLD, size=60,
        L=0, o=1.0, fx="up", se="plaque")])

S0_MYST = S("0-04-myst", "", 9, 10, lambda w: [
    big("裏で糸を引いていたのは<span style='color:#e0503a'>誰？</span>", 260, 300, 1400, size=100, L=0, o=w(0, "裏で", -0.3), se="plaque"),
    chip("一緒に見ていこう", 760, 600, GREEN, size=48, L=0, o=w(0, "一緒に", -0.2))])

SLIDES = [S0_TITLE, S0_HOW, S0_PLOT, S0_MYST]

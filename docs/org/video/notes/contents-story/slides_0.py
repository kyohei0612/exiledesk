"""章 0 はじめに (script-ch0.md、4 行、12-24 エンドゲームの全コンテンツ ストーリー紹介)。言う事 = 七つのリーグのお話を、誰が頼む → 何が起きる → ボス → 倒すと の順で話す。
題字の作りは endgame-contents/slides_0.py の写し。扉は無い。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chip, scene, slides_of, stamp
from kit import P

S = slides_of("0")

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">PoE2 1.0</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">エンドゲームの全コンテンツ</div>'
         '<div style="font-size:84px;color:#ff8a7a;margin-top:10px">ストーリーをざっと紹介</div></div>')

S0_TITLE = S("0-01-title", "", 1, 2, lambda w: [
    scene("atlasloadingscreen", dim=0.62),
    P(TITLE, 0, 140, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("リーグ ＝ マップのおまけの仕掛け", 160, 620, GOLD, size=44, L=1, o=w(1, "おまけ", -0.3)),
    chip("リーグごとに 頼みに来る人とお話", 1000, 620, GREEN, size=44, L=1, o=w(1, "頼みに来る", -0.3))])

ORDER = [("誰が頼む", GOLD), ("何が起きる", GREEN), ("ボスは誰", RED), ("倒すと", BLUE)]
S0_ORDER = S("0-02-order", "七つのお話", 3, 4, lambda w: [
    scene("atlasloadingscreen", dim=0.78),
    *[box(f"{i + 1}. {t}", 160 + i * 410, 300, 370, color=c, size=44, L=0, o=max(0.1, w(0, t, -0.3)))
      for i, (t, c) in enumerate(ORDER)],
    stamp("ネタばらし注意", 700, 580, size=60, color=RED, L=1, o=w(1, "ネタばらし", 0.0)),
    chip("自分の目で見たい人は 気をつけて", 560, 740, PINK, size=40, L=1, o=w(1, "自分の目", -0.3))])

SLIDES = [S0_TITLE, S0_ORDER]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章 0 は扉が無い。
from fit import fit  # noqa: E402

fit(SLIDES, {})

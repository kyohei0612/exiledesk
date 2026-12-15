"""章 6 決戦と旅立ち・まとめ・宣伝 (script-ch6.md、18 行)。引用の札はクライアント 1.0 の台詞のまま。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, quote, scene, slides_of

S = slides_of("6")

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "決戦と旅立ち", "館の一番下へ", "#b8862a"))

S6_FIGHT = S("6-01-fight", "伯爵夫人の裏切り", 2, 5, lambda w: [
    scene("baronandbeast"),
    face("ironcountarmoured", "ジオノール伯爵", "", 180, 220, w=360, h=380, color=RED, L=0, o=1.0),
    quote("オリアナ！檻を開けよ。魔獣を解き放て！<br>約束したものを寄越せ！", "伯爵", 620, 230, 1200, size=44, L=1, o=w(1, "オリアナ", -0.3)),
    quote("いいや、お前は期待外れだった。<br>……さようなら、『我が夫』", "伯爵夫人オリアナ", 620, 510, 1200, size=44, L=2, o=w(2, "冷たかった", -0.3))])

S6_WOLF = S("6-02-wolf", "狂狼、そして東へ", 6, 8, lambda w: [
    box("狂狼", 200, 260, 620, color=RED, size=72, sub="伯爵が姿を変えた<br>狼の化け物", L=0, o=1.0, se="plaque"),
    arrow(860, 320, L=1, o=w(1, "行き先", -0.3)),
    box("東の砂漠<br>ヴァスティリへ", 1020, 260, 700, color=GOLD, size=60, sub="オリアナと魔獣を追う", L=1, o=w(1, "ヴァスティリ", -0.3)),
    face("hoodedone", "一緒に旅立つ", "", 1230, 560, w=280, h=200, color=BLUE, L=2, o=w(2, "一緒に", -0.3))])

S6_LEADER = S("6-03-leader", "生まれより中身", 9, 11, lambda w: [
    face("rendly", "レンリー", "みんなのまとめ役に", 220, 220, L=0, o=1.0),
    chip("生まれ ✕ → 中身 ○", 780, 380, GOLD, size=52, L=1, o=w(1, "中身", -0.3), se="plaque"),
    face("una", "ウーナ", "「あなたのことを<br>歌にする」", 1400, 220, color=PINK, L=2, o=w(2, "ウーナ", -0.3))])

S6_SUM = S("6-04-sum", "まとめ", 12, 14, lambda w: [
    box("① 伯爵がそそのかされて種子を奪う → オガムが病に<br>② 主人公が縛られた男を助け、伯爵を倒す<br>③ 魔獣はオリアナが持ち去り、東へ",
        180, 250, 1560, color=GOLD, size=48, L=0, o=0.2, fx="up", se="plaque")])

S6_AD = S("6-05-ad", "", 15, 18, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=0, o=w(0, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=1, o=w(1, "記事", -0.3))])

SLIDES = [S6_DOOR, S6_FIGHT, S6_WOLF, S6_LEADER, S6_SUM, S6_AD]

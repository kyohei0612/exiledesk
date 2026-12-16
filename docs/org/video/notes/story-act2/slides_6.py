"""章 6 フードをかぶった者の正体・まとめ・宣伝 (script-ch6.md、23 行)。引用の札はクライアント 1.0 の台詞のまま。
フードを取ったシンの肖像は png/poe2_endgame_sinnohood.png。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, arrow, box, chdoor, chip, face, quote, recap, slides_of, stamp

S = slides_of("6")
SAND = "#d8a048"
PURP = "#9a6ad0"

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "フードをかぶった者の正体", "神殿で", BLUE))

S6_REVEAL = S("6-01-reveal", "神殿で", 2, 4, lambda w: [
    face("act_1_hoodedone", "フードをかぶった者", "", 160, 220, w=340, h=340, color=BLUE, L=0, o=1.0),
    arrow(530, 330, L=1, o=w(1, "神だ", -0.3)),
    face("endgame_sinnohood", "シン", "神", 660, 220, w=340, h=340, color=PURP, L=1, o=w(1, "シン", -0.3), se="plaque"),
    quote("私は……神だ。私は美徳の盗人。我が名はシン。<br>魔獣を……新たに芽吹こうとしている<br>穢れの種子を作ったのは私だ",
          "フードをかぶった者", 1060, 240, 760, size=38, L=1, o=w(1, "種子", -0.3))])

S6_PAST = S("6-02-past", "シンの昔", 5, 10, lambda w: [
    box("もとは人間", 160, 240, 760, color=BLUE, size=60, sub="お兄さんに、無理やり神にされた", L=0, o=1.0, se="plaque"),
    box("ケスの日々", 1000, 240, 760, color=SAND, size=60, sub="奥さんと娘と暮らしていた", L=1, o=w(1, "ケス", -0.3)),
    chip("娘は、シン自身の裏切りで死なせてしまった", 160, 560, RED, fg="#fff", size=42, L=2, o=w(2, "娘", -0.3)),
    chip("「それが人々を救う唯一の方法だと思った」", 160, 670, PURP, fg="#fff", size=42, L=3, o=w(3, "当時", -0.3)),
    stamp("なぜ？ は まだ謎", 1240, 560, 52, color=PINK, L=5, o=w(5, "なぜ", -0.3))])

S6_NEXT = S("6-03-next", "南のジャングルへ", 11, 12, lambda w: [
    box("沈んだ昔の都「ウトザール」", 260, 230, 1400, color=GREEN, size=60, sub="南のジャングルへ", L=0, o=1.0, se="plaque"),
    face("act_2_asala", "アサラ", "", 560, 450, w=280, h=230, color=SAND, L=1, o=w(1, "アサラ", -0.3)),
    chip("「砂漠の端まで送ろう」", 880, 560, SAND, size=44, L=1, o=w(1, "砂漠の端", -0.3))])

S6_SUM1 = S("6-04-sum1", "", 13, 13, lambda w: [recap("フードをかぶった者の正体は<br>魔獣の種子を作った神、シン", L=0, o=0.6)])

S6_SUM = S("6-05-sum", "アクト 2 のまとめ", 14, 18, lambda w: [
    box("① オリアナが、よみがえらせた王ジャマンラに魔獣を育てさせる<br>② 主人公と砂漠の民が、角笛で道を開いて王を倒す<br>③ 魔獣はまた逃げ、フードをかぶった者は神シンだった",
        160, 250, 1600, color=GOLD, size=44, L=0, o=1.0, fx="up", se="plaque")])

S6_AD = S("6-06-ad", "", 19, 23, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_DOOR, S6_REVEAL, S6_PAST, S6_NEXT, S6_SUM1, S6_SUM, S6_AD]

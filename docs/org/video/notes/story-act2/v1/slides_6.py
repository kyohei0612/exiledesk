"""章 6 フードをかぶった者の正体・まとめ・宣伝 (script-ch6.md、20 行)。引用の札はクライアント 1.0 の台詞のまま。
フードを取ったシンの肖像は png/poe2_endgame_sinnohood.png (紙 2026-12-15-npc-portraits.md のフードをかぶった者の行)。"""

from kit import (
    BLUE,
    GOLD,
    GREEN,
    PINK,
    RED,
    arrow,
    box,
    chdoor,
    chip,
    face,
    quote,
    slides_of,
    stamp,
)

S = slides_of("6")
SAND = "#d8a048"
PURP = "#9a6ad0"

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "フードをかぶった者の正体", "魔獣は、また逃げた", BLUE))

S6_REVEAL = S("6-01-reveal", "神殿で", 2, 4, lambda w: [
    face("act_1_hoodedone", "フードをかぶった者", "", 160, 220, w=340, h=340, color=BLUE, L=0, o=1.0),
    arrow(530, 330, L=1, o=w(1, "神だ", -0.3)),
    face("endgame_sinnohood", "シン", "神 (美徳の盗人)", 660, 220, w=340, h=340, color=PURP, L=1, o=w(1, "シン", -0.3), se="plaque"),
    quote("私は……神だ。私は美徳の盗人。我が名はシン。<br>魔獣を……新たに芽吹こうとしている<br>穢れの種子を作ったのは私だ",
          "フードをかぶった者", 1060, 240, 760, size=38, L=1, o=w(1, "種子", -0.3))])

S6_PAST = S("6-02-past", "シンの昔", 5, 9, lambda w: [
    box("もとは人間", 160, 240, 760, color=BLUE, size=60, sub="兄に、意思に反して神にされた", L=0, o=w(0, "人間", -0.3), se="plaque"),
    box("ケスの日々", 1000, 240, 760, color=SAND, size=60, sub="妻ガルカンと、娘がいた", L=1, o=w(1, "ケス", -0.3)),
    chip("妻は、神でいるうちに人の心をなくした", 160, 540, PURP, fg="#fff", size=42, L=2, o=w(2, "奥さん", -0.3)),
    chip("娘は、シン自身の裏切りで死なせてしまった", 160, 650, RED, fg="#fff", size=42, L=2, o=w(2, "娘", -0.3)),
    stamp("なぜ？ は まだ謎", 1240, 600, 52, color=PINK, L=4, o=w(4, "なぜ", -0.3))])

S6_HINT = S("6-03-hint", "ヒントは前から", 10, 10, lambda w: [
    face("act_2_shambrin", "シャンブリン", "「何かを感じる」", 260, 220, h=340, color=GREEN, L=0, o=w(0, "シャンブリン", -0.3)),
    face("act_2_zarka", "ザーカ", "「美徳の盗人」と<br>気づいていた", 1300, 220, h=340, color=GOLD, L=0, o=w(0, "ザーカ", -0.3)),
    chip("伏線", 880, 380, PINK, size=60, L=0, o=w(0, "ヒント", -0.2), se="stamp")])

S6_NEXT = S("6-04-next", "南のジャングルへ", 11, 13, lambda w: [
    box("沈んだ昔の都「ウトザール」", 260, 230, 1400, color=GREEN, size=60, sub="南のジャングルへ", L=0, o=1.0, se="plaque"),
    face("act_2_asala", "アサラ", "", 160, 450, w=280, h=230, color=SAND, L=1, o=w(1, "アサラ", -0.3)),
    chip("「砂漠の端まで送ろう」", 470, 560, SAND, size=38, L=1, o=w(1, "砂漠の端", -0.3)),
    face("act_2_shambrin", "シャンブリン", "", 1000, 450, w=280, h=230, color=GREEN, L=1, o=w(1, "シャンブリン", -0.3)),
    chip("「友として去る」", 1310, 560, GREEN, size=38, L=1, o=w(1, "友として", -0.3))])

S6_SUM = S("6-05-sum", "まとめ", 14, 16, lambda w: [
    box("① オリアナが、よみがえらせた王ジャマンラで魔獣を育てる<br>② 主人公とマラケスが、角笛で道を開いて王を倒す<br>③ 魔獣はまた逃げ、フードをかぶった者は神シンだった",
        160, 250, 1600, color=GOLD, size=46, L=0, o=0.2, fx="up", se="plaque")])

S6_AD = S("6-06-ad", "", 17, 20, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=0, o=w(0, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=1, o=w(1, "記事", -0.3))])

SLIDES = [S6_DOOR, S6_REVEAL, S6_PAST, S6_HINT, S6_NEXT, S6_SUM, S6_AD]

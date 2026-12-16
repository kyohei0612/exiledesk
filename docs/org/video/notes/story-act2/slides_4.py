"""章 4 伝説の角笛と、三人のボス (script-ch4.md、35 行)。ザーカと角笛 → ボス エクバブ (牙) → ボス ザルマラス (炎) → ケス → ボス アザリアン → 水の女神 (水) → まとめ。"""

from kit import BLUE, GOLD, RED, box, boss, chdoor, chip, face, quote, recap, slides_of, who_box

S = slides_of("4")
SAND = "#d8a048"

S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "伝説の角笛と、三人のボス", "砂嵐を消す道具", GOLD))

S4_HORN = S("4-01-horn", "伝説の角笛", 2, 5, lambda w: [
    face("act_2_zarka", "ザーカ", "昔話を語りつぐ<br>おばあさん", 160, 220, h=340, color=GOLD, L=0, o=1.0),
    box("風をあやつる「角笛」", 680, 240, 1080, color=SAND, size=58, sub="伝説の英雄が使っていた → 作り直す", L=1, o=w(1, "角笛", -0.3), se="plaque"),
    chip("① 牙", 700, 520, GOLD, size=56, L=2, o=w(2, "牙", -0.3)),
    chip("② 炎", 1040, 520, RED, fg="#fff", size=56, L=2, o=w(2, "炎", -0.3)),
    chip("③ 水", 1380, 520, BLUE, size=56, L=2, o=w(2, "水", -0.3))])

S4_B1 = S("4-02-ekbab", "ボス① 古代の戦象エクバブ", 6, 13, lambda w: boss(
    "bosses/act2_Ekbab.jpg", "古代の戦象エクバブ",
    "大昔から生きる、<br>大きな戦いの象", "その牙が、角笛の材料。<br>牙をわたさない", "「牙」が手に入る",
    ((2, 0.3), (5, 0.3), (7, 0.3)), color=GOLD))

S4_B2 = S("4-03-zalmarath", "ボス② 巨像ザルマラス", 14, 21, lambda w: boss(
    "bosses/act2_Zalmarath.jpg", "巨像ザルマラス",
    "石でできた、<br>とても大きな像の戦士", "炎の儀式の<br>「試練」の相手", "試練に合格。<br>「炎のルビー」が手に入る",
    ((2, 0.3), (5, 0.3), (7, 0.3))))

S4_KETH = S("4-04-keth", "三つ目の「水」", 22, 22, lambda w: [
    box("ケス", 560, 260, 800, color=BLUE, size=72, sub="砂に埋もれた昔の都<br>神殿の奥に「水」がある", L=0, o=1.0, se="plaque")])

S4_B3 = S("4-05-azarian", "ボス③ 見捨てられた息子アザリアン", 23, 32, lambda w: boss(
    "bosses/act2_Azarian.jpg", "見捨てられた息子アザリアン",
    "水の女神の子。赤ちゃんの時に<br>砂漠に置いていかれた", "自分を捨てた母をうらんで<br>「母の罪だ！」", "「彼女は、俺のことが<br>いらなかったんだ」",
    ((2, 0.3), (5, 0.3), (7, 0.3))))

S4_GODDESS = S("4-06-goddess", "水の女神", 33, 34, lambda w: [
    who_box("水の女神", "長いあいだ動けずに<br>苦しんでいた", 160, 220, w=420, h=320, color=BLUE, L=0, o=1.0),
    quote("やっと……死ねる……感謝します……", "水の女神", 680, 280, 1080, size=48, L=1, o=w(1, "やっと", -0.3)),
    chip("最後の水 (水の精髄) が手に入る", 760, 560, BLUE, size=46, L=1, o=w(1, "最後の水", -0.3))])

S4_SUM = S("4-07-sum", "", 35, 35, lambda w: [recap("三人のボスを倒して<br>角笛の材料、牙と炎と水がそろった", L=0, o=0.6)])

SLIDES = [S4_DOOR, S4_HORN, S4_B1, S4_B2, S4_KETH, S4_B3, S4_GODDESS, S4_SUM]

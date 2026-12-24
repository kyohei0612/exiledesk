"""章 5 エクスペディション — キングスマーチの廃墟 (script-ch5.md、18 行)。言う事 = カルグール人と宝の炎を取り戻して鍛え直し、隕石から生まれた異形を倒した。
ダニグと壊れた町 → 宝の炎 → オルロス → 隕石と結界 → ボス オルロス → 鍛え直し (ファロウ・ログ) → ボス 異形 → 倒すと → まとめ。
元 = story-endgame4/slides_4.py を縮めた (ゲームでは の札は外した)。キーのボス = オルロス・異形 (頭たち 3 人は名前を出さない)。
ログは「町の商売人のログという人」(ブラック 12-24 の直し、アクト 4 のアルヴァの紹介の文)。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, big, box, chdoor, chip, face, quote, recap, row, scene, slides_of

S = slides_of("5")
PURP, FLAME = "#9a6ad0", "#ff9a4a"
DANNIG, FARROW, ROG = "png/poe2_act_4_act4dannig.png", "png/poe2_league_farrow.png", "png/poe2_act_4_act4rog.png"
OLROTH, ABER = "video-endgame/bosses/eg_Olroth.jpg", "video-endgame/bosses/eg_Aberration.jpg"

S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "エクスペディション", "キングスマーチの廃墟", BLUE))

S5_DANNIG = S("5-01-dannig", "ダニグとキングスマーチ", 2, 3, lambda w: [
    scene("fallenstar", dim=0.74),
    face("", "ダニグ", "", 160, 220, w=300, h=300, file=DANNIG, color=BLUE, L=0, o=0.1, se="plaque"),
    box("カルグール ＝ 海の向こうの国", 520, 230, 1100, color=BLUE, size=46, L=0, o=w(0, "カルグール ＝", -0.3)),
    chip("ダニグたちの故郷", 520, 360, GOLD, size=40, L=0, o=w(0, "故郷", -0.3)),
    quote("穢れそのものは止められたが、<br>衝撃波が圧倒的だった", "ダニグ", 520, 490, 1100, size=42, L=1, o=w(1, "穢れ", -0.4)),
    chip("大災害で 町は全部破壊された", 520, 770, RED, fg="#fff", size=40, L=1, o=w(1, "全部破壊", -0.3))])

S5_FLAME = S("5-02-flame", "宝の炎", 4, 5, lambda w: [
    scene("fallenstar", dim=0.78),
    box("トリスケリオン・フレイム", 160, 220, 1000, color=FLAME, size=56, sub="昔の遠征隊の宝", L=0, o=0.1, se="plaque"),
    chip("遠征隊 ＝ 遠くへ調べに行く一団", 160, 440, GOLD, size=40, L=0, o=w(0, "遠征隊 ＝", -0.3)),
    chip("宝は どこへいった？", 160, 580, PINK, size=44, L=1, o=0.1)])

S5_OLROTH = S("5-03-olroth", "オルロス", 6, 7, lambda w: [
    scene("fallenstar", dim=0.78),
    box("オルロス", 160, 220, 600, color=RED, size=56, sub="ダニグのご先祖", L=0, o=0.1),
    chip("宝を盗んでいった", 820, 250, RED, fg="#fff", size=40, L=0, o=w(0, "盗んで", -0.3)),
    quote("禁断の魔石を最初に使い始めた者だった", "ダニグ", 160, 440, 1300, size=46, L=1, o=w(1, "禁断の魔石", -0.4)),
    chip("禁断 ＝ 使ってはいけない", 160, 640, GOLD, size=40, L=1, o=w(1, "禁断 ＝", -0.3))])

S5_COMET = S("5-04-comet", "隕石", 8, 10, lambda w: [
    scene("fallenstar", dim=0.8),
    chip("何が起きる？", 160, 220, PINK, size=44, L=0, o=0.1),
    chip("島々をめぐって オルロスを追う", 160, 330, BLUE, fg="#fff", size=40, L=1, o=w(1, "島々", -0.3)),
    box("町の近くに 隕石が落ちる", 160, 440, 700, color=RED, size=44, L=1, o=w(1, "隕石", -0.3), se="plaque"),
    chip("結界があって 近づけない", 900, 460, PURP, fg="#fff", size=40, L=1, o=w(1, "結界", -0.3)),
    quote("トリスケリオン・フレイムは<br>あらゆる脅威を追い払うと言われていた", "ダニグ", 160, 570, 1300, size=40, L=2, o=w(2, "トリスケリオン", -0.4), fx="fade")])

S5_OLBOSS = S("5-05-olboss", "ボス オルロス", 11, 11, lambda w: [
    scene("fallenstar", dim=0.82),
    face("", "破滅の元凶、オルロス", "ボス", 160, 230, w=380, h=470, file=OLROTH, color=RED, fit="center/contain", L=0, o=0.1, se="plaque"),
    row("誰？", "宝の炎を盗んだ ダニグのご先祖", 240, GOLD, x=600, w=1160, L=0, o=0.3),
    row("なぜ戦う？", "宝の炎を取り戻す", 420, RED, x=600, w=1160, L=0, o=w(0, "取り戻す", -0.3)),
    row("倒すと", "炎は その戦いで砕けてしまう", 600, GREEN, x=600, w=1160, L=0, o=w(0, "砕けて", -0.3))])

S5_FORGE = S("5-06-forge", "鍛え直す", 12, 13, lambda w: [
    scene("fallenstar", dim=0.8),
    face("", "ファロウ", "", 160, 220, w=300, h=200, file=FARROW, color=GOLD, L=0, o=0.1),
    chip("ダニグとファロウが 鍛え直す", 520, 240, GOLD, size=40, L=0, o=w(0, "ファロウ", -0.3)),
    chip("鍛え直す ＝ 熱してたたいて作り直す", 520, 350, FLAME, size=40, L=0, o=w(0, "鍛え直す ＝", -0.3)),
    face("", "ログ", "町の商売人", 160, 510, w=300, h=140, file=ROG, color=GREEN, L=1, o=w(1, "商売人", -0.3)),
    quote("エゾミアとカルグールのルーン鍛冶が<br>共同作業をするのは初めてかもしれない！", "ログ", 520, 540, 1300, size=42, L=1, o=w(1, "エゾミア", -0.4))])

S5_ABER = S("5-07-aberration", "ボス 異形", 14, 16, lambda w: [
    scene("fallenstar", dim=0.84),
    face("", "異形", "ボス", 160, 230, w=560, h=400, file=ABER, color=RED, fit="center/contain", L=0, o=0.1, se="plaque"),
    row("誰？", "炎で結界を解き 隕石を調べると出る", 240, GOLD, x=780, w=1000, L=0, o=w(0, "隕石を", -0.3)),
    row("正体は？", "「まるでヴェリシウムと穢れが……<br>融合したみたいだ」", 420, RED, x=780, w=1000, L=1, o=w(1, "まるで", -0.4)),
    chip("ヴェリシウム ＝ 隕石の不思議な素材", 780, 640, GOLD, size=38, L=1, o=w(1, "ヴェリシウム ＝", -0.3)),
    chip("倒すと？", 780, 750, PINK, size=40, L=2, o=0.1)])

S5_WIN = S("5-08-win", "倒すと", 17, 17, lambda w: [
    scene("fallenstar", dim=0.8),
    box("炎はよみがえり、カルグール人に希望が戻る", 160, 260, 1600, color=GREEN, size=50, L=0, o=0.1, se="plaque"),
    big("「カルグールのために！」", 160, 500, 1600, size=96, L=0, o=w(0, "カルグールのために", -0.3))])

S5_SUM = S("5-09-sum", "", 18, 18, lambda w: [recap("カルグール人と宝の炎を取り戻して鍛え直し<br>隕石から生まれた異形を倒した", L=0, o=0.3)])

SLIDES = [S5_DOOR, S5_DANNIG, S5_FLAME, S5_OLROTH, S5_COMET, S5_OLBOSS, S5_FORGE, S5_ABER, S5_WIN, S5_SUM]

from fit import fit  # noqa: E402

fit(SLIDES, {"5-00-door": 0.2})

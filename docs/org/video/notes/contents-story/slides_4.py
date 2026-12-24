"""章 4 リチュアル — カイル・タルス (script-ch4.md、18 行)。言う事 = イーファの頼みで霧の王とボダックを倒して、イーファを休ませた。
イーファの霊と頼み → 霧の王は名で生まれた悪魔 → カイル・タルスと作戦 → ボス 霧の王 → マハの声 → ボス ボダック → 休めた・ドルイドの小話 → まとめ。
元 = story-endgame4/slides_3.py を縮めた (ゲームでは の札は外した)。キーのボス = 霧の王・ボダック。"""

from kit import GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp, who_box

S = slides_of("4")
PURP = "#9a6ad0"
AOIFE_G, AOIFE = "png/poe2_act_1_aoife.png", "png/poe2_endgame_aoifeliving.png"
KING, BODACH = "video-endgame/bosses/eg_KingInTheMists.jpg", "video-endgame/bosses/eg_Bodach.jpg"

S4_DOOR = S("4-00-door", "", 1, 1, lambda w: chdoor("4", "リチュアル", "カイル・タルス", GREEN))

S4_AOIFE = S("4-01-aoife", "イーファの頼み", 2, 3, lambda w: [
    scene("ritualhub", dim=0.74),
    face("", "イーファ", "霊", 160, 220, w=300, h=300, file=AOIFE_G, color=GREEN, L=0, o=0.1, se="plaque"),
    chip("霊 ＝ 死んだ人のたましい", 520, 240, GOLD, size=40, L=0, o=w(0, "霊 ＝", -0.3)),
    quote("名も無き者たちの王……霧の王に殺されたの", "イーファ", 520, 350, 1300, size=44, L=0, o=w(0, "名も無き", -0.4)),
    quote("霧の王は私の肉体を支配している", "イーファ", 520, 560, 1300, size=44, L=1, o=w(1, "霧の王は", -0.4)),
    chip("頼み ＝ 体を取り戻して 安息を", 520, 760, GREEN, size=40, L=1, o=w(1, "頼みは", -0.3))])

S4_MIST = S("4-02-mist", "霧の王", 4, 5, lambda w: [
    scene("ritualhub", dim=0.78),
    box("安息 ＝ やすらかに休むこと", 160, 220, 1000, color=GREEN, size=46, L=0, o=0.1),
    box("霧の王 ＝ 名前を付けられて生まれた悪魔", 160, 390, 1400, color=RED, size=48, L=0, o=w(0, "霧の王は", -0.3), se="plaque"),
    chip("何が起きる？", 160, 580, PINK, size=44, L=1, o=0.1)])

S4_CAER = S("4-03-caer", "カイル・タルス", 6, 7, lambda w: [
    scene("ritualhub", dim=0.76),
    face("", "イーファ", "", 160, 220, w=300, h=300, file=AOIFE, color=GREEN, L=0, o=0.1),
    box("カイル・タルス", 520, 220, 700, color=GREEN, size=52, sub="拠点", L=0, o=w(0, "カイル", -0.3), se="plaque"),
    chip("名前に大きな力がある", 1280, 240, GOLD, size=40, L=0, o=w(0, "名前に", -0.3)),
    quote("ここで私の名を言ってはならないわ！", "イーファ", 520, 420, 1300, size=46, L=0, o=w(0, "ここで私の", -0.4)),
    quote("奴の儀式を行い、貢物を捧げるの", "イーファ", 520, 620, 900, size=44, L=1, o=w(1, "奴の儀式", -0.4)),
    chip("貢物 ＝ ささげ物", 1450, 650, GOLD, size=40, L=1, o=w(1, "貢物 ＝", -0.3))])

S4_KING = S("4-04-king", "ボス 霧の王", 8, 9, lambda w: [
    scene("ritualhub", dim=0.82),
    face("", "霧の王", "ボス", 160, 230, w=380, h=470, file=KING, color=RED, fit="center/contain", L=0, o=0.1, se="plaque"),
    row("誰？", "名付けで生まれた悪魔<br>イーファを殺した王", 240, GOLD, x=600, w=1160, L=0, o=w(0, "霧の王", -0.3)),
    row("なぜ戦う？", "イーファの体を取り戻す", 450, RED, x=600, w=1160, L=0, o=w(0, "取り戻す", -0.3)),
    row("倒すと", "イーファは……まだ休めない？", 600, GREEN, x=600, w=1160, L=1, o=w(1, "やっと", -0.3))])

S4_MHACHA = S("4-05-mhacha", "マハの声", 10, 12, lambda w: [
    scene("ritualhub", dim=0.82),
    who_box("マハ", "女神の化身", 160, 220, w=300, h=240, color=PURP, L=0, o=0.1, se="plaque"),
    chip("化身 ＝ 姿を変えて現れたもの", 520, 240, GOLD, size=40, L=0, o=w(0, "化身 ＝", -0.3)),
    quote("霧の王は私たちの悲しみの始まりでした。<br>ですがボダックが……その終わりです", "マハ", 520, 350, 1300, size=42, L=1, o=w(1, "霧の王は", -0.4)),
    chip("ボダック ＝ 闇そのものの戦士", 520, 610, RED, fg="#fff", size=40, L=2, o=w(2, "闇そのもの", -0.3)),
    chip("女神の三姉妹が 結界の下に封じた", 520, 720, PURP, fg="#fff", size=40, L=2, o=w(2, "三姉妹", -0.3))])

S4_BODACH = S("4-06-bodach", "ボス ボダック", 13, 15, lambda w: [
    scene("ritualhub", dim=0.84),
    face("", "ボダック", "ボス", 160, 230, w=560, h=400, file=BODACH, color=RED, fit="center/contain", L=0, o=0.1, se="plaque"),
    row("誰？", "闇そのものの戦士", 240, GOLD, x=780, w=1000, L=0, o=0.3),
    row("なぜ戦う？", "「この世での名を捨てなければいけません」<br>名を捨てて 闇へ入る", 400, RED, x=780, w=1000, L=0, o=w(0, "この世での", -0.4)),
    row("倒すと", "「闇は追い返され……<br>名も無き者たちには勝ち目はなくなった」", 610, GREEN, x=780, w=1000, L=2, o=w(2, "闇は", -0.4))])

S4_REST = S("4-07-rest", "やっと休めた", 16, 17, lambda w: [
    scene("ritualhub", dim=0.8),
    quote("感じるわ……ついに休むことができるのね", "イーファ", 160, 220, 1300, size=46, L=0, o=0.1),
    stamp("安息", 1560, 240, size=60, color=GREEN, L=0, o=w(0, "やっと", 0.0)),
    face("", "イーファ", "", 160, 420, w=300, h=260, file=AOIFE, color=GREEN, L=1, o=0.2),
    chip("小話 ドルイドで遊ぶと", 520, 440, GOLD, size=40, L=1, o=w(1, "ドルイドで", -0.3)),
    quote("ここにいるわ、私の愛", "イーファ", 520, 550, 800, size=46, L=1, o=w(1, "ここにいる", -0.4)),
    chip("ドルイドの亡くなった連れ合い", 520, 740, PINK, size=40, L=1, o=w(1, "亡くなった", -0.3))])

S4_SUM = S("4-08-sum", "", 18, 18, lambda w: [recap("イーファの頼みで霧の王とボダックを倒し<br>イーファを休ませた", L=0, o=0.3)])

SLIDES = [S4_DOOR, S4_AOIFE, S4_MIST, S4_CAER, S4_KING, S4_MHACHA, S4_BODACH, S4_REST, S4_SUM]

from fit import fit  # noqa: E402

fit(SLIDES, {"4-00-door": 0.2})

"""章 6 二千年前のウトザールと、ドリヤニ (script-ch6.md、36 行)。過去の都 → ボス ナプアツィ → アゴラット → ドリヤニの声 → ボス ドリヤニ → ドリヤニの偉業 (機械の体。wiki に絵が無いので肖像と札) → アルヴァ → 決断 → まとめ。"""

from kit import GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, row, scene, slides_of, stamp

S = slides_of("6")
PURP = "#9a6ad0"
ALVA = "png/alvaportrait.png"

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "二千年前のウトザールと、ドリヤニ", "門の向こうへ", RED))

S6_PAST = S("6-01-past", "二千年前のウトザール", 2, 3, lambda w: [
    scene("act3sacrifice"),
    box("二千年前のウトザール", 460, 240, 1000, color=GOLD, size=64, sub="栄えていたころの都", L=0, o=0.5, se="plaque"),
    chip("街の人はみんな、敵として襲ってくる", 560, 600, RED, fg="#fff", size=44, L=1, o=w(1, "敵", -0.4))])

S6_B1 = S("6-02-napuatzi", "ボス ヴァイパー・ナプアツィ", 4, 11, lambda w: boss(
    "video-act3/bosses/act3_Napuatzi.jpg", "ヴァイパー・<br>ナプアツィ",
    "ヴァールの兵を率いる隊長<br>「ヴァールの牙」", "門から来る者を待ちかまえ<br>アルヴァを捕まえた", "連れていかれたアルヴァを<br>追いかけられる",
    ((2, 0.3), (4, 0.3), (7, 0.3))))

S6_AGG = S("6-03-aggorat", "アゴラット", 12, 14, lambda w: [
    scene("act3sacrifice"),
    box("アゴラット", 160, 240, 760, color=GOLD, size=64, sub="二千年前の、女王アッツィリの都", L=0, o=1.0, se="plaque"),
    quote("彼女の恩寵だけが、彼女こそが<br>お前たちに永遠の命を与えてくれる！", "アッツィリの像", 980, 240, 820, size=38, L=1, o=w(1, "像", -0.3)),
    chip("奥へ進むほど、生贄が積み上がる", 160, 620, RED, fg="#fff", size=42, L=2, o=0.3)])

S6_VOICE = S("6-04-voice", "黒の間", 15, 20, lambda w: [
    face("act_4_doryanihelmet", "ドリヤニ", "姿の見えない声", 160, 220, w=340, h=340, color=PURP, L=0, o=0.5),
    quote("アッツィリがもうすぐ魔獣と交信する！<br>攻撃をやめろ！", "ドリヤニの声", 580, 230, 1200, size=48, L=1, o=0.2),
    box("大災害の原因 ＝ 女王の「魔獣との交信」", 580, 520, 1200, color=RED, size=46, L=3, o=w(3, "大災害", -0.4), se="plaque"),
    chip("……と、ドリヤニ本人は言う", 900, 720, PINK, size=40, L=5, o=0.2)])


def _doryani(w):  # noqa: ANN001, ANN202
    return [face("", "宮廷魔術師、<br>ドリヤニ", "ボス", 160, 250, w=440, h=380, color=RED, file="video-act3/bosses/act3_Doryani.jpg", L=0, o=1.0, se="plaque"),
            row("誰？", "女王に仕える魔術師<br>魔獣にいちばんくわしい", 250, GOLD, L=2, o=0.3),
            row("なぜ戦う？", "主人公を、自分を殺しに来た<br>悪魔だと思った", 460, RED, L=4, o=0.3)]


S6_B2 = S("6-05-doryani", "ボス 宮廷魔術師、ドリヤニ", 21, 25, _doryani)

S6_MECH = S("6-06-mech", "ボス ドリヤニの偉業", 26, 28, lambda w: [
    scene("act3sacrifice"),
    face("act_4_doryanihelmet", "ドリヤニの偉業", "機械の体に乗りこむ", 160, 250, w=440, h=380, color=RED, L=0, o=w(0, "機械", -0.3), se="plaque"),
    row("二回目", "機械の体で、もう一度向かってくる", 250, RED, L=0, o=w(0, "もう一度", -0.3)),
    row("倒すと", "「待て！私なら<br>魔獣を封じられる……！」", 460, GREEN, L=2, o=0.3)])

S6_ALVA = S("6-07-alva", "アルヴァが割って入る", 29, 32, lambda w: [
    face("", "アルヴァ", "", 160, 220, w=300, h=280, color=GOLD, file=ALVA, L=0, o=1.0),
    quote("やめて！なぜ争いあうの？！<br>あなたたち二人の望みは同じでしょ！", "アルヴァ", 520, 230, 1240, size=46, L=0, o=w(0, "やめて", -0.3)),
    box("① 古の武器", 520, 520, 600, color=GOLD, size=48, sub="部品の一つはここ<br>残り三つはカルイの島々", L=2, o=w(2, "古の武器", -0.3), se="plaque"),
    box("② この時代は手おくれ", 1160, 520, 600, color=RED, size=44, sub="女王は耳を貸さなかった", L=3, o=w(3, "手おくれ", -0.3))])

S6_DECIDE = S("6-08-decide", "ドリヤニの決断", 33, 35, lambda w: [
    face("act_4_doryanihelmet", "ドリヤニ", "", 160, 220, w=340, h=340, color=PURP, L=0, o=1.0),
    quote("私は貴様の時代に行こう。<br>もしかすると、まだ間に合うかもしれん", "ドリヤニ", 580, 250, 1200, size=48, L=0, o=0.5),
    stamp("歴史の謎がとけた！", 700, 640, 54, color=GOLD, L=2, o=w(2, "理由", -0.3))])

S6_SUM = S("6-09-sum", "", 36, 36, lambda w: [recap("二千年前のウトザールで、魔獣にくわしい<br>ドリヤニを、今の時代へ連れていく", L=0, o=0.6)])

SLIDES = [S6_DOOR, S6_PAST, S6_B1, S6_AGG, S6_VOICE, S6_B2, S6_MECH, S6_ALVA, S6_DECIDE, S6_SUM]

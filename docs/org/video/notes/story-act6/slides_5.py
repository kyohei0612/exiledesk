"""章 5 ドリヤニの夢 (script-ch5.md、18 行)。ヴァールを救う夢 → 読み → ボス 奇才、ドリヤニ → 町で打ち明ける → 厳しい警告 → まとめ。"""

from kit import cast_strip, GOLD, RED, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("5")
PURP = "#9a6ad0"
B = "video-act6/bosses/"

CAST5 = [('act_4_doryanihelmet', 'ドリヤニ', 'ヴァールの<br>魔術師', PURP)]
S5_DOOR = S("5-00-door", "", 1, 1, lambda w: chdoor("5", "ドリヤニの夢", "奇才", PURP))

S5_DREAM = S("5-01-dream", "ヴァールを救う夢", 2, 6, lambda w: [*cast_strip(CAST5),
    scene("act3sacrifice"),
    face("act_4_doryanihelmet", "ドリヤニ", "民を大災害から<br>救いたい", 160, 220, w=340, h=240, color=PURP, L=0, o=1.0),
    quote("準備が整った。彼らは生まれ変わる……<br>刮目せよ！ヴァールの未来を！", "ドリヤニ", 580, 220, 1200, size=40, L=1, o=w(1, "準備が整った", -0.4)),
    quote("アッツィリは彼らを守らなかった。だが私は違う」<br>「皆を救うのだ……私こそがヴァールなのだから！", "ドリヤニ", 580, 480, 1200, size=38, L=2, o=w(2, "守らなかった", -0.4)),
    chip("読み: 民から痛みも肉体も取り去った", 580, 740, RED, fg="#fff", size=40, L=4, o=w(4, "痛みも", -0.3))])

S5_B1 = S("5-02-doryani", "ボス 奇才、ドリヤニ", 7, 13, lambda w: boss(
    B + "act6_Doryani.jpg", "奇才、<br>ドリヤニ",
    "悪夢の中で民から<br>肉体を取り去ったドリヤニ", "倒さないと本物が<br>悪夢から出られない", "「死よ……<br>どこへ行った？」",
    ((2, 0.3), (4, 0.3), (6, 0.3)), color=PURP))

S5_AFTER = S("5-03-after", "ドリヤニの打ち明け", 14, 15, lambda w: [
    face("act_4_doryanihelmet", "ドリヤニ", "", 160, 220, w=300, h=160, color=PURP, L=0, o=1.0),
    quote("時々魔獣が眠りの中で私に語りかけ、<br>私に魔術の研究を進めるよう促している気がした", "ドリヤニ", 540, 220, 1240, size=36, L=0, o=w(0, "時々魔獣", -0.4)),
    quote("私は自分には奴の誘惑が効かぬと思っていた。<br>それは……誤りだったかも知れん", "ドリヤニ", 160, 520, 1600, size=40, L=1, o=w(1, "誘惑", -0.4))])

S5_WARN = S("5-04-warn", "厳しい警告", 16, 17, lambda w: [
    chip("主人公「犠牲を払ってたのはあんたじゃなく連中だったがな」", 160, 220, GOLD, size=38, L=0, o=1.0),
    quote("確かに超えてはならぬ一線はある。私はそれを良く知っていると思っていた。<br>あの夢は……厳しい警告だった", "ドリヤニ", 160, 360, 1600, size=40, L=1, o=w(1, "一線", -0.4)),
    stamp("厳しい警告", 1240, 640, L=1, o=w(1, "警告", -0.3))])

S5_SUM = S("5-05-sum", "", 18, 18, lambda w: [recap("民を救いたい願いが<br>民の体を作り変える魔術にゆがんだ", L=0, o=0.6)])

SLIDES = [S5_DOOR, S5_DREAM, S5_B1, S5_AFTER, S5_WARN, S5_SUM]

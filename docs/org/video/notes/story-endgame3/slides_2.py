"""章 2 ドリヤニの謎 (script-ch2.md、14 行、12-22 後編へ移した版)。町の選択肢 (ゲームでは) →ウェイゲートの支援者 → 言えない事・究極の知恵の代償 → 「奴」→ 正体は語られない → 恐怖は健全だ → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, game, quote, face, recap, scene, slides_of, who_box

S = slides_of("2")
PURP = "#9a6ad0"
DORY = "act_4_doryani"

CAST2 = [(DORY, "ドリヤニ", "ヴァールの<br>魔術師", PURP), ("", "支援者", "正体は不明", BLUE), ("", "奴", "大災害を<br>止めた代償", RED)]
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "ドリヤニの謎", "支援者と「奴」", PURP))

S2_TALK = S("2-01-talk", "クエストの外の話", 2, 2, lambda w: [*cast_strip(CAST2),
    scene("ziggarautencampment", dim=0.72),
    game("マップの合間に、町でドリヤニに話しかける<br>選択肢「パトロン」「警告の言葉」「恐怖」を選ぶと聞ける", 160, 220, 1600, size=44, L=0, o=1.0,
         head="ゲームでは (クエストの外)", se="plaque")])

S2_BACK = S("2-02-backer", "ウェイゲートの支援者", 3, 4, lambda w: [
    scene("atlasloadingscreen", dim=0.76),
    face(DORY, "ドリヤニ", "", 1460, 210, w=300, h=110, color=PURP, L=0, o=0.6),
    box("支援者", 160, 220, 900, color=BLUE, size=60, sub="ウェイゲートは一人で作れた物じゃない", L=0, o=1.0, se="plaque"),
    quote("あの装置は、特別な支援者によって成し得たものだ", "ドリヤニ", 160, 450, 1600, size=40, L=0, o=w(0, "あの装置", -0.4)),
    quote("彼らは今、私たちを見守り、苦しみに笑っているだろう", "ドリヤニ", 160, 650, 1600, size=40, L=1, o=0.4, fx="fade")])

S2_PRICE = S("2-03-price", "言えない事", 5, 8, lambda w: [
    scene("crumblingcity", dim=0.78),
    chip("支援者ってだれ？", 160, 665, PINK, size=44, L=0, o=1.0, out_L=3),
    quote("多くの謎めいた言葉を聞かされた。何かを求められたが、今は言うべきではない", "ドリヤニ", 160, 220, 1600, size=34, L=1, o=w(1, "多くの", -0.4)),
    quote("大災害を止めるために、私は究極の知恵に頼り、恐ろしい代償を払った。<br>その代償は今もどこかで存在している", "ドリヤニ", 160, 400, 1600, size=36,
          L=2, o=w(2, "大災害を", -0.4)),
    quote("そして、奴は私より狡猾で危険だ", "ドリヤニ", 160, 655, 800, size=36, L=3, o=w(3, "そして", -0.4)),
    chip("「奴に出会ったら、躊躇わずに完全に消せ」", 1000, 690, RED, fg="#fff", size=36, L=3, o=w(3, "奴に出会", -0.4))])

S2_WHO = S("2-04-who", "奴ってだれ？", 9, 10, lambda w: [
    scene("gatesbeast", dim=0.78),
    who_box("支援者", "ウェイゲートを作らせた", 160, 220, w=380, h=240, color=BLUE, L=0, o=1.0),
    who_box("奴", "大災害を止めた代償", 600, 220, w=380, h=240, color=RED, L=0, o=1.3),
    box("同じ？ 別？", 1060, 300, 700, color=GOLD, size=60, L=1, o=w(1, "同じ", -0.3), se="plaque"),
    chip("ゲームの中では、はっきり言われない", 160, 650, PINK, size=44, L=1, o=w(1, "はっきり", -0.3))])

S2_FEAR = S("2-05-fear", "ドリヤニの恐怖", 11, 13, lambda w: [
    scene("ziggarautencampment", dim=0.76),
    quote("私のような男が恐怖を感じることができるということに驚くかもしれない。<br>認めよう。恐怖は健全だ", "ドリヤニ", 160, 220, 1600, size=38,
          L=0, o=1.0),
    quote("今の状況は、生まれて初めて、私は知ることをも恐れている……<br>そしてそれがなぜなのかは未だわからない……", "ドリヤニ", 160, 480, 1600, size=38,
          L=1, o=w(1, "今の状況", -0.4)),
    chip("何でも知りたがるドリヤニが、知るのをこわがる", 400, 750, PINK, size=40, L=2, o=0.3)])

S2_SUM = S("2-06-sum", "", 14, 14, lambda w: [recap("ウェイゲートを作らせた謎の支援者と<br>大災害を止めた代償の「奴」。答えはまだ出ていない", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_TALK, S2_BACK, S2_PRICE, S2_WHO, S2_FEAR, S2_SUM]

"""章 3 閉じた門と、よみがえった王 (script-ch3.md、26 行)。閉じたハラニの門 → ボス バルバラ → 門を開ける → ボス 復活した王ジャマンラ → 砂嵐 → まとめ。"""

from kit import GOLD, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, stamp

S = slides_of("3")
SAND = "#d8a048"
PURP = "#9a6ad0"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "閉じた門と、よみがえった王", "二つ目の足あとの先", SAND))

S3_GATE = S("3-01-gate", "ハラニの門", 2, 6, lambda w: [
    scene("marakethloadingscreen"),
    box("ハラニの門", 560, 230, 800, color=SAND, size=64, L=0, o=1.0, se="plaque"),
    stamp("閉じている", 1420, 260, 54, L=1, o=w(1, "閉じて", -0.3)),
    chip("「収穫」(死者を魔獣に) をじゃまされないため", 260, 480, RED, fg="#fff", size=42, L=2, o=0.3),
    chip("リスが知っていた、秘密の通り道", 480, 640, GOLD, size=48, L=4, o=w(4, "秘密", -0.3))])

S3_BOSS1 = S("3-02-balbala", "ボス 裏切り者バルバラ", 7, 14, lambda w: boss(
    "bosses/act2_Balbala.jpg", "裏切り者バルバラ",
    "力の薬ほしさに仲間を裏切った、<br>昔のリーダー。罰で封じられた", "封印を解いた主人公に、<br>「力を示そう」と襲う", "通り道を抜けて、<br>門の上に出られる",
    ((2, 0.3), (6, 0.3), (6, w(6, "倒すと", -0.3))), color=PURP))

S3_OPEN = S("3-03-open", "門を開ける", 15, 15, lambda w: [
    face("act_2_asala", "アサラ", "戦士を連れて駆けつける", 160, 220, h=340, color=SAND, L=0, o=1.0),
    box("閉じた門を<br>一つずつ開けていく", 700, 300, 1000, color=GOLD, size=60, L=0, o=w(0, "閉じた門", -0.3), se="plaque")])

S3_BOSS2 = S("3-04-jamanra", "ボス 復活した王ジャマンラ", 16, 24, lambda w: boss(
    "bosses/act2_Jamanra_Risen.jpg", "復活した王ジャマンラ",
    "砂に捨てられた昔の英雄。<br>オリアナがよみがえらせた", "魔獣を育てて、マラケスに<br>仕返しがしたい", "逃げて、魔法の砂嵐で<br>道をふさぐ",
    ((2, 0.3), (5, 0.3), (8, w(8, "砂嵐", -0.3)))))

S3_STORM = S("3-05-storm", "魔法の砂嵐", 25, 25, lambda w: [
    scene("caravanlandscape"),
    quote("これは自然な砂嵐ではない！<br>魔法には魔法で対抗せねばならない", "セケマのアサラ", 260, 300, 1400, size=52, L=0, o=1.0),
    chip("魔法には、魔法で", 700, 640, PINK, size=52, L=0, o=w(0, "魔法には", -0.3))])

S3_SUM = S("3-06-sum", "", 26, 26, lambda w: [recap("門は開いたけど<br>王は魔法の砂嵐で道をふさいで逃げた", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_GATE, S3_BOSS1, S3_OPEN, S3_BOSS2, S3_STORM, S3_SUM]

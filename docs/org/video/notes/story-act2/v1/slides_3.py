"""章 3 閉じた門と、よみがえった王 (script-ch3.md、13 行)。ハラニの門・裏切り者の通路とバルバラ・門の戦い・砂嵐。"""

from kit import (
    GOLD,
    GREEN,
    PINK,
    RED,
    box,
    chdoor,
    chip,
    face,
    quote,
    scene,
    slides_of,
    stamp,
    who_box,
)

S = slides_of("3")
SAND = "#d8a048"
PURP = "#9a6ad0"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "閉じた門と、よみがえった王", "千年で初めて閉じた「ハラニの門」", SAND))

S3_PATH = S("3-01-path", "裏切り者の通路", 2, 5, lambda w: [
    box("忘れられた秘密の通り道", 160, 250, 1000, color=GOLD, size=58, sub="昔、セケマのバルバラが<br>仲間を裏切った時に使った道", L=1, o=w(1, "秘密", -0.3), se="plaque"),
    face("act_2_balbala", "バルバラ", "罰で魂を精霊に。<br>千年閉じこめられた", 1360, 220, h=340, color=PURP, L=2, o=w(2, "バルバラ", -0.3)),
    chip("ハラニの門は、閉じたまま", 700, 750, RED, fg="#fff", size=40, L=0, o=1.0),
    chip("主人公が魂を解き放つ", 360, 620, GREEN, size=48, L=2, o=w(2, "解き放つ", -0.4))])

S3_KING = S("3-02-king", "復活した王", 6, 9, lambda w: [
    scene("marakethloadingscreen"),
    chip("三つの門を、一つずつ開ける", 160, 230, SAND, size=44, L=0, o=1.0),
    who_box("ジャマンラ", "よみがえった王<br>(復活した王)", 160, 340, w=400, h=280, color=RED, L=1, o=w(1, "ジャマンラ", -0.3), se="plaque"),
    quote("マラケスは王に跪いたりはしない", "セケマのアサラ", 660, 400, 1100, size=50, L=2, o=w(2, "マラケスは", -0.3))])

S3_STORM = S("3-03-storm", "魔法の砂嵐", 10, 13, lambda w: [
    scene("caravanlandscape"),
    box("砂を嵐に変えて<br>道をふさぐ", 160, 240, 700, color=RED, size=56, L=0, o=1.0, se="plaque"),
    quote("これは自然な砂嵐ではない！<br>魔法には魔法で対抗せねばならない", "セケマのアサラ", 160, 520, 1100, size=44, L=1, o=w(1, "自然", -0.3)),
    chip("ジャマンラの昔の死に方", 1290, 250, PINK, size=40, L=3, o=w(3, "死んだ", -0.3)),
    stamp("説が分かれる", 1360, 420, 54, color=PINK, L=3, o=w(3, "食い違", -0.2))])

SLIDES = [S3_DOOR, S3_PATH, S3_KING, S3_STORM]

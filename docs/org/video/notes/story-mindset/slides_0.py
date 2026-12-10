"""章 0 導入 (script-ch0.md、12 行)。題字 → 誰向けの回か → 芯の一言。"""

from kit import GOLD, GREEN, PINK, RED, P, arrow, big, box, chip, core, slides_of, xmark

S = slides_of("0")

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:64px;color:#ffd36b;letter-spacing:6px">1.0 から始める人へ</div>'
         '<div style="font-size:104px;color:#f0e2bd;line-height:1.25;margin-top:18px">ストーリーで<span style="color:#e0503a">燃え尽きない</span>ための<br>心構え</div></div>')

# --- 1〜3 行: 題字 → 前は途中で挫折 ---
S0_TITLE = S("0-01-title", "", 1, 3, lambda w: [
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    box("前は… 途中のボスで<span style='color:#e0503a'>心が折れた</span>", 460, 640, 1000, color="#8a7a66", size=46,
        L=2, o=w(2, "途中", -0.3), fx="up")])

# --- 4〜7 行: 誰向け・技でなく心構え・ながら聞き ---
S0_WHO = S("0-02-who", "今日は「心構え」の回", 4, 7, lambda w: [
    chip("初めて遊ぶ人", 250, 290, GREEN, L=0, o=w(0, "これから", -0.2)),
    chip("復帰する人", 820, 290, GOLD, L=0, o=w(0, "復帰", -0.2)),
    chip("一度やめた人", 1340, 290, PINK, L=0, o=w(0, "そういう人", -0.2)),
    box("攻略の技", 330, 460, 520, color="#6e665a", size=56, L=1, o=w(1, "攻略の技", -0.2), fx="up"),
    xmark(520, 448, 140, L=1, o=w(1, "じゃなくて", 0.0), fx="pop", ok="札に打つ ✕"),
    arrow(912, 478, L=1, o=w(1, "持っておいて", -0.2), fx="fade"),
    box("心構え", 1070, 460, 520, color=GOLD, size=56, L=1, o=w(1, "心構え", -0.3), se="plaque"),
    chip("ラジオ感覚で、ながら聞き OK", 560, 690, "#c9a95a", size=46, L=2, o=w(2, "ラジオ", -0.3))])

# --- 8〜12 行: 根性でなく準備 → 芯の一言 ---
S0_CORE = S("0-03-core", "", 8, 12, lambda w: [
    big("根性？", 360, 300, 500, size=110, L=0, o=w(0, "根性", -0.2), out_L=2),
    xmark(540, 300, 140, L=1, o=w(1, "じゃなくて", -0.1), fx="pop", ok="字に打つ ✕", out_L=2),
    big("<span style='color:#ffd36b'>準備</span>の話", 1060, 300, 500, size=110, L=1, o=w(1, "準備", -0.2), out_L=2),
    core(260, 210, 1400, L=2, o=0.5, fx="zoom", se="plaque")])

SLIDES = [S0_TITLE, S0_WHO, S0_CORE]

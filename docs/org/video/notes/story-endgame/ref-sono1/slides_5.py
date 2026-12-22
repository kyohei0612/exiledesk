"""章 5 本筋その 1 のまとめ・感想 (script-ch5.md、14 行、12-21 ゲームの進みと合わせた版)。その 1 のまとめ (ゲームの進み ①〜④) → 感想 → 話しかけてみよう → 宣伝。
次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, box, chip, game, scene, slides_of

S = slides_of("5")
PURP = "#9a6ad0"

S7_ALL = S("5-01-sum", "本筋その 1 のまとめ", 1, 5, lambda w: [
    scene("divinity", dim=0.78),
    game("クエスト「先人の遺産」→ ジッグラトの避難所へ", 160, 220, 1600, size=36, head="ゲームの進み ①", L=0, o=1.0, se="plaque"),
    game("最初のマップ ＝ ウェイゲートの試運転 → マップを回るうちに塔が光る", 160, 370, 1600, size=36, head="ゲームの進み ②", L=2, o=0.3),
    game("先人の塔でビーコン → 霊脈の中心に城塞と燃えるモノリス", 160, 520, 1600, size=36, head="ゲームの進み ③", L=3, o=0.3),
    game("古のゲートウェイから城塞へ → 中央の台でテクロドを解き放つ", 160, 670, 1600, size=36, head="ゲームの進み ④", L=4, o=0.3)])

S7_TALK = S("5-02-talk", "ストーリーの感想", 6, 9, lambda w: [
    chip("マップに夢中で、お話は見のがしがち", 160, 230, PINK, size=44, L=0, o=1.0, se="plaque"),
    chip("町の人に話しかけないと聞けない話も多い", 160, 345, GOLD, size=44, L=1, o=w(1, "町の人", -0.3)),
    chip("めたん: 主人公でウェイゲートをためすドリヤニ", 160, 460, PURP, fg="#fff", size=44, L=1, o=w(1, "個人的", -0.3)),
    chip("ずんだもん: テクロドの「ついに……自由だ！」", 160, 575, GREEN, size=44, L=2, o=w(2, "テクロド", -0.3)),
    box("マップの合間に、ドリヤニやアルヴァに話しかけてみよう", 160, 700, 1600, color=BLUE, size=44, L=3, o=w(3, "話しかけて", -0.3))])

S7_AD = S("5-03-ad", "", 10, 14, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S7_ALL, S7_TALK, S7_AD]

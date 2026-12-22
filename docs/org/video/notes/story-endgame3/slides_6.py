"""章 6 まとめ・今の形勢・感想 (script-ch6.md、13 行、12-22 易しい版)。片がついた三つ → 残っているのは二つ → 感想 → 宣伝。次回予告はしない。"""

from kit import GOLD, GREEN, PINK, box, chip, face, row, scene, slides_of, who_box

S = slides_of("6")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"
LURK = "png/poe2_league_lurkingcreature.png"

S6_DONE = S("6-01-done", "全体のまとめ", 1, 5, lambda w: [
    scene("wellofsouls", dim=0.8),
    chip("片がついた三つ", 160, 215, GOLD, size=42, L=0, o=1.0, se="plaque"),
    face(DORY, "ドリヤニ", "", 160, 320, w=200, h=70, color=PURP, L=1, o=0.2),
    row("ドリヤニ", "穢れの源を倒して、世界を落ち着かせた", 330, PURP, x=420, w=1340, L=1, o=0.3),
    face("", "ジャド", "", 160, 480, w=200, h=70, file=JADO, color=GOLD, L=2, o=0.2),
    row("ジャド", "ぬすまれた危ない道具を取り戻した", 490, GOLD, x=420, w=1340, L=2, o=0.3),
    face("", "ヒルダ", "", 160, 640, w=200, h=70, file=HILDA, color=GREEN, L=3, o=0.2),
    row("ヒルダ", "大きな獣を四匹狩りきった", 650, GREEN, x=420, w=1340, L=3, o=0.3),
    chip("三つとも、片がついた", 600, 215, GREEN, size=42, L=4, o=0.2, se="stamp")])

S6_LEFT = S("6-02-left", "今の形勢", 6, 6, lambda w: [
    scene("wellofsouls", dim=0.78),
    box("残っているのは二つ", 160, 220, 900, color=PURP, size=56, L=0, o=max(1.0, w(0, "残っている", -0.3)), se="plaque"),
    face(DORY, "ドリヤニ", "", 160, 400, w=300, h=180, color=PURP, L=0, o=w(0, "ドリヤニが", -0.3)),
    chip("ドリヤニがかかえる秘密", 160, 730, PURP, fg="#fff", size=40, L=0, o=w(0, "ドリヤニが", 0.0)),
    who_box("クーラマク", "アビサルの王", 960, 400, w=300, h=180, color=GOLD, L=0, o=w(0, "井戸の下", -0.3)),
    chip("井戸の下で目覚めつつある", 960, 730, GOLD, size=40, L=0, o=w(0, "井戸の下", 0.0))])

S6_TALK = S("6-03-talk", "ストーリーの感想", 7, 8, lambda w: [
    face("", "ジャド", "", 160, 220, w=240, h=120, file=JADO, color=GOLD, L=0, o=w(0, "ジャドの", -0.3)),
    chip("ずんだもん: ジャドのロアの話が、一番じんときた", 440, 250, GREEN, size=42, L=0, o=w(0, "ジャドの", -0.3), se="plaque"),
    face("", "彷徨う化け物", "", 160, 440, w=260, h=120, file=LURK, color=GREEN, L=1, o=w(1, "井戸の化け物", -0.3)),
    chip("めたん: テクロドと井戸の化け物、同じアビサルなのに仲間じゃない", 460, 470, PURP, fg="#fff", size=38, L=1, o=w(1, "テクロド", -0.3))])

S6_AD = S("6-04-ad", "", 9, 13, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_DONE, S6_LEFT, S6_TALK, S6_AD]

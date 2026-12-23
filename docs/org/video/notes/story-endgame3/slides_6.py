"""章 6 まとめ・今の形勢・感想 (script-ch6.md、19 行、12-23 に約 12 分の版へふくらませた)。言う事は 1 つ: 五つのお話のうち三つは片がつき、
ドリヤニの秘密と目覚めつつあるクーラマクの二つが残っている。
五つのお話の表 → 片がついた三つ (判子) → 残っている二つ + 火花のなぞ → 感想 → 宣伝 (エグザイルデスク・概要欄・記事は準備中) → あいさつ。次回予告はしない。"""

from kit import BLUE, GOLD, GREEN, PINK, box, chip, face, row, scene, slides_of, stamp, who_box

S = slides_of("6")
PURP = "#9a6ad0"
DORY, JADO, HILDA = "act_4_doryani", "png/poe2_interlude_djinnordermember.png", "png/poe2_interlude_hilda.png"
LURK = "png/poe2_league_lurkingcreature.png"
FIVE = [("ドリヤニの穢れ", "穢れの源を倒して、世界を落ち着かせた", PURP), ("ドリヤニの秘密", "人に話さない秘密を、今もかかえたまま", PURP),
        ("ジャドの道具", "ぬすまれた危ない道具を、四つとも取り戻した", GOLD), ("ヒルダの獣", "強くなった大きな獣を、四匹とも狩りきった", GREEN),
        ("アビス", "井戸の底で、クーラマクの器を倒した", BLUE)]

S6_FIVE = S("6-01-five", "全体のまとめ", 1, 6, lambda w: [
    scene("wellofsouls", dim=0.82),
    chip("本筋とは別の、五つのお話", 160, 205, GOLD, size=38, L=0, o=1.0, se="plaque"),
    *[row(label, text, 312 + i * 98, c, x=160, w=1600, L=i + 1, o=0.3) for i, (label, text, c) in enumerate(FIVE)]])

S6_DONE = S("6-02-done", "片がついた三つ", 7, 8, lambda w: [
    scene("wellofsouls", dim=0.8),
    chip("どれが片づいた？ どれが残っている？", 160, 220, PINK, size=42, L=0, o=1.0),
    face(DORY, "ドリヤニ", "穢れ", 160, 340, w=340, h=240, color=PURP, L=1, o=w(1, "穢れ", -0.3)),
    face("", "ジャド", "道具", 560, 340, w=340, h=240, file=JADO, color=GOLD, L=1, o=w(1, "道具", -0.3)),
    face("", "ヒルダ", "獣", 960, 340, w=340, h=240, file=HILDA, color=GREEN, L=1, o=w(1, "獣", -0.3)),
    stamp("片がついた", 1380, 440, size=60, L=1, o=w(1, "片がついた", -0.3), se="stamp")])

S6_LEFT = S("6-03-left2", "残っている二つ", 9, 12, lambda w: [
    scene("wellofsouls", dim=0.8),
    box("残っているのは二つ", 160, 220, 560, color=PURP, size=52, L=0, o=max(1.0, w(0, "残っている", -0.3)), se="plaque"),
    face(DORY, "ドリヤニ", "", 160, 380, w=300, h=180, color=PURP, L=0, o=w(0, "ドリヤニが", -0.3)),
    chip("ドリヤニがかかえる秘密", 160, 760, PURP, fg="#fff", size=38, L=0, o=w(0, "ドリヤニが", 0.0)),
    who_box("クーラマク", "アビサルの王", 760, 220, w=300, h=180, color=GOLD, L=1, o=w(1, "王の", -0.3)),
    chip("井戸の下で目覚めつつある", 760, 760, GOLD, size=38, L=1, o=w(1, "井戸の下", 0.0)),
    chip("シンが盗んだと言われた<br>クーラマクの火花のなぞ", 1320, 300, PINK, size=36, L=2, o=w(2, "シンが", -0.3)),
    chip("これからのお話を、楽しみに", 1320, 520, GREEN, size=36, L=3, o=w(3, "これから", -0.3))])

S6_TALK = S("6-04-talk2", "ストーリーの感想", 13, 14, lambda w: [
    face("", "ジャド", "", 160, 220, w=240, h=120, file=JADO, color=GOLD, L=0, o=max(1.0, w(0, "ジャドの", -0.3))),
    chip("ずんだもん: ジャドのロアの話が、一番じんときた", 440, 250, GREEN, size=42, L=0, o=max(1.0, w(0, "ジャドの", -0.3)), se="plaque"),
    face("", "彷徨う化け物", "", 160, 440, w=260, h=120, file=LURK, color=GREEN, L=1, o=w(1, "井戸の化け物", -0.3)),
    chip("めたん: テクロドと井戸の化け物、同じアビサルなのに仲間じゃない", 460, 470, PURP, fg="#fff", size=38, L=1, o=w(1, "テクロド", -0.3))])

S6_AD = S("6-05-ad2", "", 15, 19, lambda w: [
    box("エグザイルデスク<br><span style='font-size:44px;color:#ffd36b'>exiledesk.com</span>", 560, 200, 800, color=GOLD, size=72,
        sub="無料のクラフトシミュレーター", L=0, o=1.0, se="plaque"),
    chip("概要欄のリンクから", 760, 540, GREEN, size=48, L=1, o=w(1, "概要欄", -0.3)),
    chip("初心者さん向けの記事、準備中", 630, 680, PINK, size=48, L=2, o=w(2, "記事", -0.3))])

SLIDES = [S6_FIVE, S6_DONE, S6_LEFT, S6_TALK, S6_AD]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py。本筋のオーナー 12-22「空白多くない？」と同じ)。
# 章の扉だけは止めを足して 3.5 秒にする。
from fit import fit  # noqa: E402

fit(SLIDES, {})

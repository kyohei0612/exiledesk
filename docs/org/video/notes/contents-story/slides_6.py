"""章 6 アッツィリの神殿 (script-ch6.md、11 行)。言う事 = ドリヤニと大災害の日へ戻って赤き女王アッツィリを倒したが、大災害は止められなかった。
女王とドリヤニ → リラ・ヴァールと大災害 → 赤き融和と大災害の日へ → ボス 赤き女王 → まとめ。
元 = story-endgame4/slides_5.py を縮めた。キーのボス = アッツィリ (2 段)。絵の無いアッツィリは影絵の札。シポカドは出さない。"""

from kit import BLUE, GOLD, RED, box, chdoor, chip, face, quote, recap, row, scene, slides_of, who_box

S = slides_of("6")
PURP = "#9a6ad0"
DORY = "act_4_doryanihelmet"

S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "アッツィリの神殿", "大災害の日へ", RED))

S6_COURT = S("6-01-court", "女王とドリヤニ", 2, 4, lambda w: [
    scene("atziriloadingscreen", dim=0.74),
    who_box("アッツィリ", "ヴァール帝国の女王", 160, 220, w=300, h=240, color=RED, L=0, o=0.1, se="plaque"),
    face(DORY, "ドリヤニ", "ヴァールの科学者", 520, 220, w=300, h=240, color=PURP, L=0, o=w(0, "ドリヤニ", -0.3)),
    quote("ここが全てが始まった場所……リラ・ヴァール。<br>アッツィリの宮廷だ。", "ドリヤニ", 880, 240, 980, size=40, L=1, o=w(1, "ここが", -0.4)),
    box("大災害 ＝ ヴァール帝国が一晩でほろんだ災い", 160, 640, 1500, color=RED, size=46, L=2, o=w(2, "大災害", -0.3))])

S6_FUSION = S("6-02-fusion", "大災害の日へ", 5, 7, lambda w: [
    scene("atziriloadingscreen", dim=0.78),
    box("赤き融和", 160, 220, 600, color=RED, size=56, sub="女王が魔獣と結びつく", L=0, o=w(0, "赤き融和", -0.3), se="plaque"),
    chip("仕組みを作らされたのが ドリヤニ", 820, 250, GOLD, size=40, L=0, o=w(0, "作らされた", -0.3)),
    chip("大災害の日の宮殿へ戻って 女王を止める", 160, 440, BLUE, fg="#fff", size=40, L=1, o=w(1, "大災害の日", -0.3)),
    quote("私の科学者としての知識全てが<br>過去は変えられないと言っている", "ドリヤニ", 160, 560, 1200, size=42, L=2, o=w(2, "私の科学者", -0.4))])

S6_BOSS = S("6-03-boss", "ボス 赤き女王、アッツィリ", 8, 10, lambda w: [
    scene("atziriloadingscreen", dim=0.82),
    who_box("赤き女王<br>アッツィリ", "ボス", 160, 230, w=440, h=380, color=RED, L=0, o=0.1, se="plaque"),
    row("誰？", "大昔のヴァール帝国の女王<br>「あれは……妾を愛している。」", 240, GOLD, x=680, w=1100, L=0, o=w(0, "あれは", -0.4)),
    row("なぜ戦う？", "大災害の前に 女王を止める", 450, RED, x=680, w=1100, L=0, o=w(0, "信じきって", -0.3)),
    row("二段目", "ゆりかごで「邪悪な毒蛇」に", 600, PURP, x=680, w=1100, L=1, o=w(1, "邪悪な毒蛇", -0.4)),
    row("倒すと", "「ヴァールの大災害を防ぐことには失敗した。」<br>それでもドリヤニは「もう一度やってみなければ！」", 720, BLUE, x=680, w=1100, L=2,
        o=w(2, "ヴァールの大災害", -0.4))])

S6_SUM = S("6-04-sum", "", 11, 11, lambda w: [recap("女王は倒せたが<br>大災害は止められなかった", L=0, o=0.3)])

SLIDES = [S6_DOOR, S6_COURT, S6_FUSION, S6_BOSS, S6_SUM]

from fit import fit  # noqa: E402

fit(SLIDES, {"6-00-door": 0.2})

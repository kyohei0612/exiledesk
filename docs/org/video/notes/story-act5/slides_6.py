"""章 6 九人の揺りかご: 剪定の儀式 (script-ch6.md、26 行)。揺りかご → 九人の候補とルメリウス → 学長の記録・ネロの手紙 → 儀式 → 子どもたちの死 → エッシー → ボス パウリウス → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("6")
PURP = "#9a6ad0"
B = "video-act5/bosses/"
CED, ESS = "act_5_cedrus_portrait", "act_5_essie"

CAST6 = [(B + 'act5_Lumerius.jpg', 'ルメリウス', '救世主の候補<br>オリアナの息子', GOLD), (ESS, 'エッシー', '七人目の候補<br>生意気な子', PINK),
         (B + 'act5_Paulius.jpg', 'パウリウス', 'ボス<br>エッシーの守護者', RED)]
S6_DOOR = S("6-00-door", "", 1, 1, lambda w: chdoor("6", "九人の揺りかご", "救世主を選ぶ剪定の儀式", RED))

S6_CRADLE = S("6-01-cradle", "九人の揺りかご", 2, 5, lambda w: [*cast_strip(CAST6),
    quote("揺りかごはオリアナの野望の中心だ", "セドラス", 160, 220, 1000, size=46, L=0, o=w(0, "揺りかごは", -0.4)),
    chip("赤ちゃんのころから集めて何年も試練", 160, 420, BLUE, size=42, L=1, o=0.2),
    chip("残った九人 ＝ 救世主の候補", 160, 540, GOLD, size=44, L=2, o=0.2),
    face("", "ルメリウス", "候補の一人<br>オリアナの息子", 1300, 220, w=420, h=360, color=GOLD, file=B + "act5_Lumerius.jpg", L=2, o=w(2, "ルメリウス", -0.3), se="plaque")])

S6_NOTE = S("6-02-note", "記録と手紙", 6, 9, lambda w: [
    chip("学長の記録：「模範的な生徒」", 160, 220, GOLD, size=42, L=0, o=w(0, "模範", -0.4)),
    quote("唯一の懸念があるとすれば、彼が支配的な母の囁きに<br>耳を傾け続けているということだ", "学長の記録", 160, 330, 1600, size=40, L=1, o=w(1, "唯一", -0.4)),
    chip("彼 ＝ ルメリウス　母 ＝ オリアナ", 1150, 220, PURP, fg="#fff", size=36, L=1, o=w(1, "彼は", -0.3)),
    quote("選択の儀式は博打ではない。<br>正しき子が選ばれる、それは間違いない", "ネロの手紙 (オリアナへ)", 160, 580, 1300, size=42, L=2, o=w(2, "選択", -0.4))])

S6_RITE = S("6-03-rite", "剪定の儀式", 10, 16, lambda w: [
    box("剪定の儀式", 160, 220, 640, color=RED, size=60, sub="剪定 ＝ 木の枝を切って形を整える", L=0, o=w(0, "剪定", -0.3), se="plaque"),
    quote("飲むのだ、楽園の子らよ！<br>恐れることはない……", "儀式", 880, 220, 900, size=42, L=1, o=0.1),
    quote("息子の血と母の肉によって……<br>見よ！救世主は選ばれた……ルメリウス！", "儀式", 880, 470, 900, size=40, L=2, o=0.1),
    chip("ほとんどの子は死ぬ", 160, 560, PURP, fg="#fff", size=44, L=3, o=w(3, "ほとんど", -0.3)),
    chip("「母の肉」＝ 兄弟のお母さんの亡骸という見方も", 160, 720, GOLD, size=34, L=5, o=0.2),
    chip("セドラス「なんてことを！許されんぞ！」", 1060, 720, GREEN, size=34, L=6, o=w(6, "なんて", -0.4))])

S6_ESSIE = S("6-04-essie", "エッシー", 17, 18, lambda w: [
    face(ESS, "エッシー", "生き残った<br>候補の一人", 160, 220, w=400, h=360, color=PINK, L=0, o=w(0, "エッシー", -0.3), se="plaque"),
    quote("お前が……お前がやったのね！<br>この異端者を殺さないと！", "エッシー", 620, 260, 1140, size=44, L=1, o=0.1)])

S6_B1 = S("6-05-paulius", "ボス 九人の守護者、パウリウス", 19, 25, lambda w: boss(
    B + "act5_Paulius.jpg", "九人の守護者、<br>パウリウス",
    "口のきけない守護者<br>いつもエッシーに付いていた", "異端者だと思われて<br>おそいかかってくる", "「起きなさい、この馬鹿！」<br>エッシーが叫ぶ",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S6_SUM = S("6-06-sum", "", 26, 26, lambda w: [recap("儀式でオリアナの息子ルメリウスが救世主に<br>エッシーのほかの子どもたちは死んでしまった", L=0, o=0.6)])

SLIDES = [S6_DOOR, S6_CRADLE, S6_NOTE, S6_RITE, S6_ESSIE, S6_B1, S6_SUM]

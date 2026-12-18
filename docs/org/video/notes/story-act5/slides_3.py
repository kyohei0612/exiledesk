"""章 3 都の下を抜ける (script-ch3.md、21 行)。万神殿へ → スラム・貯水槽 → ボス 害獣の王 → パトロンプラザ → 闘士と呪いの札 → 寄り道のボス → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, boss, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("3")
PURP = "#9a6ad0"
B = "video-act5/bosses/"
CED = "act_5_cedrus_portrait"

CAST3 = [(CED, 'セドラス', '道案内<br>教団の元の幹部', GREEN), (B + 'act5_VerminLord.jpg', '害獣の王', 'ボス<br>貯水槽の主', RED)]
S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "都の下を抜ける", "スラム・貯水槽・パトロンプラザ", GOLD))

S3_WAY = S("3-01-way", "神殿への道", 2, 4, lambda w: [*cast_strip(CAST3),
    scene("act5town"),
    box("永遠なる万神殿", 160, 220, 760, color=GOLD, size=58, sub="シンのお兄さんがいる神殿", L=0, o=w(0, "永遠", -0.3), se="plaque"),
    quote("スラムを通れば、貯水槽へ辿り着ける……<br>そこからプラザへ行ける", "セドラス", 1000, 220, 760, size=40, L=1, o=w(1, "スラム", -0.4)),
    chip("セオポリス ＝ オリアスの都の名前", 1000, 560, BLUE, size=40, L=2, o=w(2, "セオポリスは", -0.3))])

S3_B1 = S("3-02-vermin", "ボス 害獣の王", 5, 11, lambda w: boss(
    B + "act5_VerminLord.jpg", "害獣の王",
    "貯水槽にすみつく<br>害獣の群れの頭", "神殿へ向かう<br>道の途中にいる", "パトロンプラザへ<br>出られる",
    ((2, 0.3), (4, 0.3), (6, 0.3))))

S3_PLAZA = S("3-03-plaza", "パトロンプラザ", 12, 17, lambda w: [
    scene("plaza"),
    box("闘士の像と碑文", 160, 220, 760, color=GOLD, size=54, sub="闘技場の名高い闘士をたたえる", L=0, o=1.0, se="plaque"),
    chip("横にはスラム生まれの呪いの札", 1000, 240, RED, fg="#fff", size=42, L=1, o=w(1, "呪い", -0.3)),
    chip("八百長で負けなくなり、スラムで乱暴", 1000, 370, PURP, fg="#fff", size=38, L=2, o=w(2, "八百長", -0.3)),
    quote("オリアスが陥落した時……スラム生まれたちが<br>闘技場になだれ込み、復讐したんだ", "セドラス", 160, 520, 1600, size=44, L=3, o=0.2),
    chip("神様の都で、下の人をふみつける都", 560, 790, BLUE, size=40, L=5, o=w(5, "ふみつける", -0.4))])

S3_SIDE = S("3-04-side", "寄り道のボス", 18, 20, lambda w: [
    face("", "トラーサスの<br>サイクロプス、スラックス", "大闘技場の寄り道", 160, 220, w=520, h=360, color=RED, file=B + "act5_ThraxCyclops.jpg", L=0, o=w(0, "トラーサス", -0.3), se="plaque"),
    quote("こいつは死んだ<br>俺の妻の名を付けた", "セドラス (剣ヴェロニカ)", 740, 230, 560, size=42, L=1, o=w(1, "こいつ", -0.4)),
    who_box("芸人、アルマンド", "快楽の巣窟の寄り道<br>倒すと浄化", 1440, 220, w=360, h=230, color=PINK, L=2, o=w(2, "アルマンド", -0.3))])

S3_SUM = S("3-05-sum", "", 21, 21, lambda w: [recap("都の下の方を抜けて<br>お兄さんのいる神殿へ近づいた", L=0, o=0.6)])

SLIDES = [S3_DOOR, S3_WAY, S3_B1, S3_PLAZA, S3_SIDE, S3_SUM]

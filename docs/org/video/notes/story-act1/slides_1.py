"""章 1 舞台と伯爵 (script-ch1.md、15 行)。オガム・エゾミアの民・永遠なる帝国・伯爵の座・主人公。"""

from kit import GOLD, GREEN, PINK, RED, arrow, big, box, chdoor, chip, face, scene, slides_of, xmark

S = slides_of("1")
GREY = "#8a7a66"

S1_DOOR = S("1-00-door", "", 1, 1, lambda w: chdoor("1", "舞台と伯爵", "森の土地「オガム」", "#5fd068"))

S1_PEOPLE = S("1-01-people", "エゾミアの民", 2, 4, lambda w: [
    scene("village"),
    box("エゾミアの民", 260, 260, 1400, color=GREEN, size=64, sub="森で暮らす人たち ・ 部族に分かれる ・ 歌で昔を伝える",
        L=0, o=w(0, "エゾミア", -0.3), se="plaque"),
    chip("たとえるなら → 昔のヨーロッパの、ケルトの森の民", 400, 560, GOLD, size=44, L=1, o=w(1, "たとえる", -0.2)),
    chip("※ たとえ。ゲームの設定そのものではありません", 520, 680, GREY, fg="#fff", size=34, L=1, o=w(1, "ケルト", 0.0))])

S1_EMPIRE = S("1-02-empire", "永遠なる帝国", 5, 7, lambda w: [
    box("永遠なる帝国", 1040, 260, 680, color=RED, size=60, sub="何百年も前の大きな国<br>(たとえるなら ローマ帝国)", L=0, o=w(0, "永遠", -0.3)),
    box("部族どうしが<br>手を組む", 200, 280, 620, color=GREEN, size=56, L=1, o=w(1, "手を組んで", -0.3)),
    arrow(880, 330, L=1, o=w(1, "戦って", -0.2)),
    xmark(1300, 280, 220, L=1, o=w(1, "追い出した", -0.2), ok="帝国の札に打つ ✕"),
    chip("帝国を追い出した！", 700, 640, GOLD, size=52, L=2, o=0.1)])

S1_COUNT = S("1-03-count", "伯爵 = 部族のリーダー", 8, 11, lambda w: [
    box("本当は<br>いちばん立派な人が<br>選ばれる座", 200, 260, 760, color=GOLD, size=54, L=0, o=1.0),
    face("ironcount", "ジオノール伯爵", "今の伯爵。<br>生まれで座に就いた", 1200, 230, L=1, o=w(1, "ジオノール", -0.3), se="plaque"),
    chip("生まれ？ それとも中身？", 230, 640, PINK, size=52, L=3, o=w(3, "生まれ", -0.2))])

CLASSES = ["warrior", "witch", "mercenary", "ranger", "sorceress", "monk"]
S1_HERO = S("1-04-hero", "主人公 = 追われて捕まった人", 12, 15, lambda w: [
    big("物語は、<span style='color:#e0503a'>絞首台</span>から始まる", 260, 380, 1400, size=84, L=0, o=1.0, out_L=1, se="plaque"),
    *[face("", "", "", 195 + i * 260, 250, w=230, h=280, file=f"png/poe2_character_{k}.png", L=1, o=w(1, "職", -0.2) + i * 0.12)
      for i, k in enumerate(CLASSES)],
    chip("どの職も「追われて、オガムで伯爵に捕まった人」", 330, 620, GOLD, size=46, L=1, o=w(1, "追われて", -0.2)),
    chip("縄から逃げて、川へ！", 700, 740, GREEN, size=46, L=3, o=w(3, "縄", -0.2))])

SLIDES = [S1_DOOR, S1_PEOPLE, S1_EMPIRE, S1_COUNT, S1_HERO]

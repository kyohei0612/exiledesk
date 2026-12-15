"""章 3 森の影と墓地 (script-ch3.md、16 行)。魂の木・アグナー・ルーンの釘・封印・墓地・喪失のラクラン。"""

from kit import GOLD, GREEN, RED, arrow, box, chdoor, chip, face, scene, slides_of

S = slides_of("3")
GREY = "#8a7a66"

S3_DOOR = S("3-00-door", "", 1, 1, lambda w: chdoor("3", "森の影と墓地", "古い森「グレルウッド」へ", "#5fd068"))

S3_TREE = S("3-01-tree", "魂の木", 2, 4, lambda w: [
    scene("oldforest"),
    box("魂の木", 220, 280, 720, color=GREEN, size=64, sub="人の形の影が<br>縛られていた", L=0, o=w(0, "魂の木", -0.3)),
    box("アグナー", 1000, 280, 720, color=GOLD, size=64, sub="伯爵が代々受け継ぐ大きな剣<br>魂を木に縛る力がある", L=2, o=w(2, "アグナー", -0.3), se="plaque")])

S3_RUNE = S("3-02-rune", "ルーンの釘", 5, 8, lambda w: [
    chip("ルーン = 力のこもった古い文字", 560, 230, GOLD, size=44, L=0, o=1.0),
    box("赤き谷", 180, 400, 440, color=RED, size=56, sub="昔の戦場", L=1, o=w(1, "赤き谷", -0.3)),
    arrow(650, 420, L=1, o=w(1, "集めて", -0.2)),
    face("rendly", "レンリー", "", 800, 340, w=300, h=260, L=1, o=w(1, "レンリー", -0.3)),
    arrow(1130, 420, L=1, o=w(1, "打ち直す", -0.4)),
    box("ルーンの釘<br>× 3", 1280, 400, 440, color=GOLD, size=56, L=1, o=w(1, "ルーンの釘", -0.3)),
    chip("でも、影は目を覚まさない…", 600, 740, GREY, fg="#fff", size=46, L=2, o=w(2, "目を覚まさない", -0.3))])

S3_SEAL = S("3-03-seal", "封印を解けるのは伯爵だけ", 9, 10, lambda w: [
    box("封印", 220, 280, 660, color=RED, size=64, sub="伯爵の剣でついた傷に<br>かかっている", L=0, o=1.0),
    arrow(920, 330, L=1, o=w(1, "昔の伯爵", -0.3)),
    box("昔の伯爵の指輪", 1060, 280, 660, color=GOLD, size=56, sub="古いお墓に眠る", L=1, o=w(1, "指輪", -0.3), se="plaque")])

S3_GRAVE = S("3-04-grave", "永遠なる帝国の墓地", 11, 14, lambda w: [
    scene("graveyard"),
    box("永遠なる帝国の墓地", 180, 280, 800, color=GREY, size=54, sub="エゾミアの民のお墓の上に<br>帝国が作った墓地", L=0, o=w(0, "永遠なる", -0.3)),
    face("thebitterone", "喪失のラクラン", "自分を昔の伯爵だと<br>思っている男", 1240, 220, L=1, o=w(1, "喪失", -0.3)),
    chip("門の先にあったのは、家族のお墓", 220, 640, RED, fg="#fff", size=46, L=2, o=w(2, "お墓", -0.3))])

S3_RING = S("3-05-ring", "昔の伯爵の指輪を手に入れた", 15, 16, lambda w: [
    box("昔の伯爵の指輪", 560, 280, 800, color=GOLD, size=64, sub="これで封印を解ける", L=0, o=1.0, se="plaque"),
    chip("本当に昔の伯爵？ → ゲームの中でもはっきりしない", 330, 620, GREY, fg="#fff", size=42, L=1, o=w(1, "本当に", -0.2))])

SLIDES = [S3_DOOR, S3_TREE, S3_RUNE, S3_SEAL, S3_GRAVE, S3_RING]

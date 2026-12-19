"""章 2 隠れ場所: エルウィニアンと黄昏の教団の正体 (script-ch2.md、25 行)。エルウィニアン → ジェムリング → 教団の起こり → 教え → 貶められし者 → 救世主の計画 → 種子に死体 → 大災害 → まとめ。"""

from kit import cast_strip, BLUE, GOLD, GREEN, PINK, RED, box, chdoor, chip, face, quote, recap, scene, slides_of, who_box

S = slides_of("2")
PURP = "#9a6ad0"
CED, ELW = "act_5_cedrus_portrait", "act_5_elwallian_portrait"

CAST2 = [(ELW, 'エルウィニアン', '貴族の娘<br>本が大好き', PINK), (CED, 'セドラス', '教団の<br>元の幹部', GREEN), ('', 'オリアナ', '黄昏の教団の<br>頭', PURP)]
S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "隠れ場所", "エルウィニアンと黄昏の教団の正体", GREEN))

S2_ELW = S("2-01-elw", "エルウィニアン", 2, 4, lambda w: [*cast_strip(CAST2),
    face(ELW, "エルウィニアン", "オリアスの貴族の娘", 160, 220, w=420, h=400, color=PINK, L=0, o=w(0, "彼女", -0.2), se="plaque"),
    quote("セドラス？生きていたのね！", "エルウィニアン", 640, 230, 1100, size=50, L=0, o=w(0, "セドラス", -0.4)),
    chip("都がほろびた時は赤ちゃん", 640, 450, GOLD, size=44, L=1, o=0.3),
    chip("こわれた都で一人で生きてきた", 640, 580, BLUE, size=44, L=2, o=0.3)])

S2_GEM = S("2-02-gem", "ジェムリング", 5, 9, lambda w: [
    box("ジェムリング", 160, 220, 760, color=GREEN, size=60, sub="体にジェムを埋められ<br>命令に従うだけになった<br>元は人間の召使い", L=0, o=1.0, se="plaque"),
    chip("最後の命令：貴族の血族を守ること", 160, 640, GOLD, size=40, L=2, o=w(2, "最後", -0.3)),
    chip("セドラスが牢を開けて連れ出した", 1000, 240, GREEN, size=42, L=3, o=w(3, "セドラスは", -0.3)),
    quote("圧政に対して<br>圧政で戦ってるだけ", "エルウィニアン (教団のこと)", 1000, 420, 760, size=48, L=4, o=w(4, "圧政", -0.4))])

S2_ORDER = S("2-03-order", "黄昏の教団とは", 10, 13, lambda w: [
    quote("イノセンスのテンプラーたちの中で生まれた、<br>静かな反乱だった", "セドラス", 160, 220, 1600, size=46, L=0, o=1.0),
    box("テンプラー", 160, 480, 760, color=GOLD, size=56, sub="神様イノセンスに仕える騎士団", L=2, o=0.2),
    box("教えの芯", 1000, 480, 760, color=PURP, size=56, sub="神様は人の上に立つ暴君<br>→ 神様のいない世界を作る", L=3, o=0.3, se="plaque")])

S2_HATE = S("2-04-hate", "シンを憎む理由", 14, 16, lambda w: [
    chip("神様たちが消えた理由を調べて", 160, 230, BLUE, size=42, L=0, o=0.3),
    chip("→ 魔獣にたどり着いた", 160, 350, BLUE, size=42, L=0, o=w(0, "魔獣", -0.3)),
    chip("シンこそ神々を裏切った者", 160, 470, RED, fg="#fff", size=44, L=0, o=w(0, "シンこそ", -0.3)),
    face("act_1_hoodedone", "シン", "", 1100, 200, w=340, h=240, color=BLUE, L=2, o=0.1),
    chip("本当に裏切り者？ → このあと分かる", 160, 620, GOLD, size=40, L=2, o=w(2, "本当に", -0.3)),
    box("貶められし者", 980, 600, 580, color=RED, size=56, sub="シンへの悪口の呼び名<br>(堕ちたる者 も同じ)", L=2, o=w(2, "貶められし者", -0.3), se="plaque")])

S2_PLAN = S("2-05-plan", "教団の計画", 17, 19, lambda w: [
    box("救世主", 160, 220, 760, color=GOLD, size=64, sub="完璧な指導者を育て<br>魔獣の力で世界を作り変えてもらう", L=0, o=w(0, "救世主", -0.3), se="plaque"),
    chip("二十年前：魔獣が殺されて計画がくずれた", 160, 600, BLUE, size=38, L=1, o=0.2),
    who_box("オリアナ", "シンが黒い種子 (魔獣の<br>もと) を持つと知らせた", 1100, 220, w=420, h=280, color=PURP, L=1, o=w(1, "オリアナ", -0.3)),
    chip("種子をうばい魔獣を育て直す", 1000, 720, RED, fg="#fff", size=40, L=2, o=w(2, "種子", -0.3))])

S2_POE1 = S("2-05b-poe1", "前の作品 PoE1 の時代", 20, 24, lambda w: [
    chip("二十年前に魔獣を殺したのは？", 160, 220, BLUE, size=44, L=0, o=1.0),
    box("PoE1 ＝ 前の作品「Path of Exile」", 160, 320, 1100, color=GOLD, size=52, sub="PoE2 はその約 20 年後のお話", L=1, o=w(1, "前の作品", -0.3), se="plaque"),
    chip("PoE1 の主人公が魔獣を倒した", 160, 540, GOLD, size=44, L=2, o=w(2, "倒した", -0.4)),
    chip("魔獣 ＝ 何百年も前の大災害の元", 160, 650, RED, fg="#fff", size=40, L=2, o=w(2, "何百年", -0.3)),
    chip("古い神々が目を覚まし、神々との戦いへ", 160, 760, PURP, fg="#fff", size=40, L=3, o=w(3, "古い神々", -0.3)),
    chip("オリアスがほろんだのも、目を覚ました神のせい", 900, 540, BLUE, size=38, L=4, o=w(4, "オリアス", -0.3))])

S2_SEED = S("2-06-seed", "種子の育て方", 25, 31, lambda w: [
    quote("肉を、死体を、無数の新鮮な死体を<br>種子に喰わせること", "セドラス", 160, 220, 1600, size=42, L=0, o=1.0),
    box("もう一度「大災害」", 160, 530, 760, color=RED, size=52, sub="育て直せば、また起きる<br>教団は承知の上", L=2, o=w(2, "大災害", -0.3), se="plaque"),
    chip("種子 → 死体を食わせて魔獣に → 暴れて大災害", 1000, 490, RED, fg="#fff", size=36, L=3, o=w(3, "種子に", -0.3)),
    chip("二千年前：女王アッツィリで国が一晩でほろぶ", 1000, 800, GOLD, size=34, L=6, o=w(6, "アッツィリ", -0.3)),
    chip("こわくなってセドラスは逃げた", 1000, 590, GREEN, size=42, L=4, o=0.2),
    chip("アクト 1〜4 のいけにえはこのため", 1000, 700, PURP, fg="#fff", size=40, L=5, o=0.3)])

S2_SUM = S("2-07-sum", "", 32, 32, lambda w: [recap("種子に死体を喰わせて魔獣を育て直し<br>救世主に世界を作り変えさせる計画", L=0, o=0.6)])

SLIDES = [S2_DOOR, S2_ELW, S2_GEM, S2_ORDER, S2_HATE, S2_PLAN, S2_POE1, S2_SEED, S2_SUM]

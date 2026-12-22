"""章 0 導入 (script-ch0.md、14 行、12-22 本筋 1 本・易しい版、「12分やろ？」で約 1:10 に)。
題字 (エンドゲームとは・ネタばらし) → おさらい (シン・魔獣・ドリヤニ) → フードの者の犠牲 (引用) → こわれた世界・あらすじ (切り札とテクロド) → 覚える物 2 つ。"""

from kit import BLUE, GOLD, GREEN, PINK, RED, P, big, box, chip, face, quote, scene, slides_of, who_box

S = slides_of("0")
PURP = "#9a6ad0"
DORY = "act_4_doryani"
SIN = "act_1_hoodedone"
TEK = "城塞で封を解いてしまう、<br>死の騎手の姿の<br>リッチ・ロード"

TITLE = ('<div class=serif style="text-align:center;font-weight:900;text-shadow:0 5px 0 #000,0 0 40px rgba(200,120,40,.5)">'
         '<div style="font-size:60px;color:#ffd36b;letter-spacing:6px">中学生でも分かる</div>'
         '<div style="font-size:100px;color:#f0e2bd;line-height:1.25;margin-top:18px">PoE2 ストーリー解説</div>'
         '<div style="font-size:80px;color:#ff8a7a;margin-top:10px">エンドゲーム 本筋のお話</div></div>')

S0_TITLE = S("0-01-title", "", 1, 4, lambda w: [
    scene("divinity", dim=0.6),
    P(TITLE, 0, 200, 1920, L=0, o=0.1, fx="down", d=0.8, se="title"),
    chip("むずかしい言葉は なるべく使わずに", 220, 640, GOLD, size=44, L=1, o=w(1, "むずかしい", -0.3)),
    chip("エンドゲーム ＝ キャンペーンのあと、マップを回る", 160, 760, BLUE, size=40, L=2, o=w(2, "マップ", -0.3)),
    chip("その中でもお話は進む", 1300, 760, GREEN, size=40, L=2, o=w(2, "お話は", -0.3)),
    chip("ネタばらし注意", 1260, 640, RED, fg="#fff", size=44, L=3, o=w(3, "ネタばらし", -0.3))])

S0_RECAP = S("0-02-recap", "アクトのおさらい", 5, 7, lambda w: [
    scene("gatesbeast", dim=0.75),
    chip("おさらい", 160, 220, GOLD, size=44, L=0, o=1.0, se="plaque"),
    face(SIN, "シン", "神様", 160, 330, w=240, h=150, color=BLUE, L=1, o=w(1, "シン", -0.3)),
    box("シンが生んだ怪物「魔獣」→ 世界中に大きな災害", 460, 330, 1320, color=RED, size=44, sub="アクト 1〜5", L=1, o=w(1, "魔獣", -0.3)),
    face(DORY, "ドリヤニ", "大昔の魔術師", 440, 530, w=240, h=150, color=PURP, L=2, o=w(2, "ドリヤニ", -0.3)),
    chip("ドリヤニと『武器』で戦う", 720, 550, BLUE, size=38, L=2, o=w(2, "武器", -0.3)),
    chip("アクト 6 シンが命と引きかえに魔獣をこわす", 720, 670, GOLD, size=38, L=2, o=w(2, "アクト 6", -0.3))])

S0_SAC = S("0-03-sacrifice", "戦いのあと", 8, 9, lambda w: [
    scene("fallenstar", dim=0.74),
    face(SIN, "シン", "フードの者", 160, 220, w=360, h=360, color=BLUE, L=0, o=1.0),
    quote("フードの者の犠牲を無駄にしてはならん……<br>彼はレイクラストにチャンスを与えてくれたのだ", "ドリヤニ", 580, 220, 1200, size=40,
          L=0, o=w(0, "フードの者", -0.4), se="plaque"),
    chip("フードの者 ＝ シン", 580, 560, BLUE, size=44, L=1, o=w(1, "シンのこと", -0.3)),
    chip("レイクラスト ＝ この世界の名前", 580, 680, GOLD, size=44, L=1, o=w(1, "この世界", -0.3))])

S0_PLOT = S("0-04-plot", "一言で言うと", 10, 12, lambda w: [
    scene("crumblingcity", dim=0.72),
    chip("もう平和？", 1500, 220, PINK, size=44, L=0, o=1.0),
    box("こわれた世界は、まだ危ないまま", 160, 220, 1280, color=PURP, size=56, L=1, o=w(1, "こわれた", -0.3), se="plaque"),
    who_box("テクロド", TEK, 160, 420, w=360, h=150, color=GREEN, L=2, o=w(2, "テクロド", -0.3)),
    box("大昔の人たちが残した「切り札」を<br>死霊の王テクロドと取り合うお話", 560, 420, 1220, color=GOLD, size=48, L=2, o=w(2, "一言", -0.3),
        fx="up", se="plaque")])

S0_TWO = S("0-05-two", "覚えておく物は 2 つ", 13, 14, lambda w: [
    scene("divinity", dim=0.78),
    box("① 切り札", 260, 300, 620, color=GOLD, size=64, sub="大昔の人たちが残した物", L=0, o=w(0, "切り札", -0.3), se="plaque"),
    box("② テクロド", 1040, 300, 620, color=GREEN, size=64, sub="切り札を取り合う相手 (死霊の王)", L=0, o=w(0, "テクロド", -0.3)),
    big("この二つで、最後までついてこられる", 160, 680, 1600, size=60, L=1, o=w(1, "最後まで", -0.3))])

SLIDES = [S0_TITLE, S0_RECAP, S0_SAC, S0_PLOT, S0_TWO]

# 札を読み切れるよう、最後の台詞の後に絵を止める秒 (オーナー 12-22「スライドが速すぎるところがある」)。
# 目安: 字の多い札は出てから max(3 秒, 字数/7 秒)、章の扉は 3.5 秒、上限 2 秒 (3 段の絵は 3.5 秒)。
TAILS = {"0-03-sacrifice": 1.6, "0-04-plot": 2.0, "0-05-two": 1.2}
for _s in SLIDES:
    _s.tail = TAILS.get(_s.id, _s.tail)

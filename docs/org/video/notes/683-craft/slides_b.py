"""章 4〜6: フラクチャーまわり・合金・ジュエルのエモーション。"""

from anim_kit import P, arrow, big, cap, card, door, ic, note, plq, src, xmark
from anim_lib import Slide
from slides_a import MACE, TG_NEW, TG_OLD, orb

EM = "Currency_DistilledEmotions_"
RUBY, EMER, SAPH, TLJ = "Jewels_RubyJewel", "Jewels_EmeraldJewel", "Jewels_SapphireJewel", "Jewels_TimelostDiamondJewel"
STAMP = ('<div class=serif style="font-size:60px;font-weight:900;color:#ff9a8a;border:4px solid #a8261a;background:rgba(80,20,14,.7);'
         'padding:6px 30px;transform:rotate(-6deg);text-shadow:0 3px 0 #000">{}</div>')


def verdict(text: str, ok: bool, x: int, y: int, w: int | None = None, **kw) -> str:
    c, mark = ("#8be28b", "✓") if ok else ("#ff7a6a", "✕")
    return P(f'<div class=serif style="font-size:52px;font-weight:900;color:{c};text-shadow:0 3px 0 #000"><span style="font-size:76px">{mark}</span> {text}</div>', x, y, w, **kw)


# ---------------- 章 4 フラクチャーまわり ----------------
S4_DOOR = Slide("4-01-door", "", "", [("m", "4 つ目はフラクチャーまわり。ルールが 3 つ変わるわ。", "章の扉")],
                door("④", "フラクチャーまわり", "固定する MOD のルールが変わる", ["fracture"]), tail=1.6)

S4_ORB = Slide(
    "4-02-orb", "④ フラクチャーまわり", "フラクチャーオーブの<em>使える条件</em>が変わる",
    [("m", "フラクチャーオーブは、レアの装備の MOD を 1 つ固定するカレンシー。", "オーブのアイコンが飛び込む"),
     ("m", "前は、MOD が 4 つ付いていれば使えたわ。", "【前の動き】MOD 4 つの札の 1 行が固定される → 大きな ✕"),
     ("m", "今は「フラクチャーできる MOD」が 4 つ必要よ。冒涜 MOD は数えないの。", "【今の動き】冒涜 MOD の札は固定できる数に入らず、使えない"),
     ("z", "冒涜 MOD は、次で説明してほしいのだ。", "冒涜 MOD の行が光る")],
    [ic("fracture", 200, 775, 400, L=0, o=0.2, fx="spin", out_L=1, out_o=3.0),
     card("装備 (レア)", [("MOD 1", "m"), ("MOD 2", "m"), dict(old=("MOD 3", "m"), new=("MOD 3 (固定)", "g"), L=1, o=1.0, lock=True), ("MOD 4", "m")],
          110, 300, 640, L=1, o=0.1, fx="left"),
     P(TG_OLD, 134, 270, L=1, o=0.4),
     xmark(150, 360, 560, 440, L=1, o=3.0),
     card("装備 (レア)", [("MOD 1", "m"), ("MOD 2", "m"), ("MOD 3", "m"), ("冒涜 MOD", "d", 2, 1.4)], 1000, 300, 640, L=2, o=0.2, fx="right"),
     P(TG_NEW, 1024, 270, L=2, o=0.5, fx="zoom"),
     verdict("固定できるのは 3 つ", False, 1000, 790, 800, L=2, o=2.8, fx="zoom", pulse=True),
     P('<div class="serif" style="font-size:46px;font-weight:900;color:#c9a0ff;text-shadow:0 3px 0 #000">冒涜 MOD は数えない</div>', 1000, 870, L=3, o=0.2, fx="up", pulse=True),
     src("#1336")],
    still_line=(2, 3.4),
)

S4_DESEC = Slide(
    "4-03-desecrated", "④ フラクチャーまわり", "冒涜 MOD に「<em>フラクチャーできない</em>」と書かれる",
    [("m", "冒涜 MOD には、「フラクチャーできない」と書かれるようになったわ。", "札の冒涜 MOD に「フラクチャーできない」の札が付く"),
     ("m", "動きは前と同じ。オーブはほかの MOD を選ぶの。説明に書かれただけよ。", "オーブが冒涜 MOD を避けて、別の行を指す")],
    [card("装備 (レア)", [("MOD 1", "m"), ("MOD 2", "m"), ("冒涜 MOD", "d", 0, 0.8), ("MOD 4", "m")], 110, 300, 760, L=0, o=0.2, fx="left"),
     P('<div class=serif style="font-size:44px;font-weight:900;color:#ff9a8a;border:3px solid #a8261a;background:rgba(80,20,14,.7);padding:10px 22px;text-shadow:0 3px 0 #000">フラクチャーできない</div>',
       930, 560, L=0, o=2.2, fx="right", pulse=True),
     ic("fracture", 180, 1180, 330, L=1, o=0.3, fx="spin"),
     P('<div class=serif style="font-size:50px;font-weight:900;color:#ffd36b;text-shadow:0 3px 0 #000">ほかの MOD を選ぶ</div>', 1000, 700, 800, L=1, o=1.8, fx="up"),
     src("#1337")],
    still_line=(1, 2.5),
)

S4_BREACH = Slide(
    "4-04-breach", "④ フラクチャーまわり", "ブリーチのエッセンスの<em>品質 +20%</em>は、最初から固定",
    [("m", "前は、ブリーチのエッセンスの「品質の最大値 +20%」は、普通の MOD として付いたの。", "【前の動き】普通の行が付く → 大きな ✕"),
     ("m", "今は、最初からフラクチャー MOD。あとから消せないし、フラクチャー MOD は 1 装備に 1 つだけだから、あとのフラクチャーオーブは使えなくなるわ。", "【今の動き】光って錠が掛かる、オーブに ✕")],
    [orb("#9a5cff", "ブリーチのエッセンス", 110, L=0, o=0.2, fx="pop"),
     card("宝飾品 (レア)", [("MOD 1", "m"), ("品質の最大値 +20%", "m", 0, 1.8)], 110, 400, 700, old=True, L=0, o=0.8, fx="left"),
     P(TG_OLD, 134, 370, L=0, o=1.2),
     xmark(190, 440, 520, 380, L=0, o=4.2),
     card("宝飾品 (レア)", [("MOD 1", "m"), dict(old=("品質の最大値 +20%", "m"), new=("品質の最大値 +20%", "g"), L=1, o=0.8, lock=True)],
          1000, 400, 760, L=1, o=0.1, fx="right"),
     P(TG_NEW, 1024, 370, L=1, o=0.4, fx="zoom"),
     ic("fracture", 180, 1100, 700, L=1, o=3.8, fx="spin"),
     P('<div class="serif" style="font-size:150px;font-weight:900;color:#ff5a4a;text-shadow:0 0 30px #a8261a">✕</div>', 1090, 690, L=1, o=4.8, fx="zoom", pulse=True),
     cap("フラクチャー MOD は 1 装備に 1 つ", 110, 780, 1000, L=1, o=3.0, fx="up"),
     src("#1338")],
    still_line=(1, 5.5),
)

# ---------------- 章 5 合金 ----------------
S5_DOOR = Slide("5-01-door", "", "", [("m", "5 つ目は合金。武器とベルトの MOD が変わるわ。", "章の扉")],
                door("⑤", "合金", "武器とベルトの MOD が変わる"), tail=1.6)

S5_CELESTIAL = Slide(
    "5-02-celestial", "⑤ 合金", "天体の合金は<em>クリティカルヒット率</em>に",
    [("z", "合金って？", "合金の玉が出る"),
     ("m", "MOD を 1 つ取り除いて、決まった MOD を 1 つ付けるカレンシーよ。", "取り除く → 付ける"),
     ("m", "前は、天体の合金をマーシャルウェポンに使うと、アタックスピード 5〜8% 増加が付いたの。", "【前の動き】武器の札にアタックスピードが付く → 大きな ✕"),
     ("m", "今は、クリティカルヒット率 5〜8% 増加よ。", "【今の動き】クリティカルヒット率が付く"),
     ("m", "命中力の行が残るかは、まだ。実装が楽しみですね。", "青い枠")],
    [orb("#e8d890", "天体の合金", 110, L=0, o=0.2, fx="pop"),
     ic(MACE, 150, 1520, 225, L=0, o=0.6, fx="left"),
     P('<div class="serif" style="font-size:46px;font-weight:900;color:#f0e2bd;text-shadow:0 3px 0 #000;display:flex;gap:30px;align-items:center"><span style="color:#ff7a6a">MOD を 1 つ取り除く</span><span style="color:#e0503a;font-size:70px">→</span><span style="color:#ffd36b">決まった MOD を付ける</span></div>', 560, 240, 1100, L=1, o=0.4, fx="up"),
     card("武器 (レア)", [("命中力 +327〜427", "d"), ("MOD 2", "m"), dict(old=("(取り除かれる MOD)", "r"), new=("アタックスピード 5〜8% 増加", "g"), L=2, o=1.0, lock=False, fr=True)],
          110, 400, 700, old=True, L=2, o=0.1, fx="left"),
     P(TG_OLD, 134, 370, L=2, o=0.4),
     xmark(150, 450, 600, 400, L=2, o=3.6),
     card("武器 (レア)", [("命中力 ？", "d"), ("MOD 2", "m"), dict(old=("(取り除かれる MOD)", "r"), new=("クリティカルヒット率 5〜8% 増加", "g"), L=3, o=0.8, lock=False, fr=True)],
          1020, 400, 780, L=3, o=0.1, fx="right"),
     P(TG_NEW, 1044, 370, L=3, o=0.4, fx="zoom"),
     note("命中力の行が残るかは、まだ出ていません。実装が楽しみですね", L=4, o=0.3, fx="up"), src("#1333")],
    still_line=(3, 3.0),
)

S5_SWIFT = Slide(
    "5-03-swift", "⑤ 合金", "迅速の合金は、ベルトに<em>フラスコチャージ</em>を付けなくなる",
    [("m", "前は、迅速の合金をベルトに使うと、「フラスコは毎秒 0.75〜1 チャージを得る」が付いたの。", "【前の動き】ベルトの札にその行が付く → 大きな ✕"),
     ("m", "今は、それを付けなくなったわ。ベルトに使えなくなるかは、まだ出ていないの。実装が楽しみですね。", "【今の動き】行が付かない、青い枠"),
     ("m", "かわりに、さっきのベルトの新しいプレフィックスでチャージが付くわ。", "新しいプレフィックスの札が出て矢印でつながる")],
    [orb("#cfd8e0", "迅速の合金", 110, L=0, o=0.2, fx="pop"),
     ic("Belts_Basetypes_Belt01", 200, 120, 330, L=0, o=0.5, fx="left"),
     card("ベルト (レア)", [("MOD 1", "m"), ("フラスコは毎秒 0.75〜1 チャージを得る", "g", 0, 2.4), ("MOD 3", "m")], 360, 330, 1100, old=True, L=0, o=0.8, fx="up"),
     P(TG_OLD, 384, 300, L=0, o=1.4),
     xmark(480, 380, 800, 330, L=0, o=5.2),
     card("ベルト (レア)", [("MOD 1", "m"), dict(old=("(取り除かれる MOD)", "r"), new=("（付かない）", "d"), L=1, o=0.8, lock=False), ("MOD 3", "m")],
          360, 330, 1100, L=1, o=0.1, fx="up"),
     P(TG_NEW, 384, 300, L=1, o=0.4, fx="zoom"),
     note("ベルトに使えなくなるかは、まだ出ていません。実装が楽しみですね", L=1, o=3.0, fx="up", out_L=2),
     ic("Flasks_Basetypes_FlaskLife01", 150, 130, 640, L=2, o=0.3, fx="spin"),
     arrow(320, 690, L=2, o=1.0),
     plq("新しいプレフィックス「フラスコは毎秒フラスコチャージ +0.56〜0.62」", 470, 660, 1300, L=2, o=1.6, fx="right", pulse=True),
     src("#1334")],
    still_line=(2, 2.5),
)

S5_OMEN = Slide(
    "5-04-omen", "⑤ 合金", "結晶化のお告げは、<em>合金にも</em>効くと書かれる",
    [("m", "左側と右側の結晶化のお告げに、合金にも効くと書かれたわ。説明だけの変更よ。", "2 つのお告げ + 合金の玉、「説明だけ」のスタンプ"),
     ("m", "左はプレフィックスだけ、右はサフィックスだけを取り除くお告げなの。", "左右の説明の札")],
    [ic("OmenofSinistralCrystallisation", 240, 200, 300, L=0, o=0.3, fx="left"),
     ic("OmenofDextralCrystallisation", 240, 560, 300, L=0, o=0.9, fx="right"),
     P('<div class=serif style="font-size:90px;font-weight:900;color:#ffd36b">＋</div>', 830, 360, L=0, o=1.5, fx="zoom"),
     P('<div style="display:flex;align-items:center;gap:16px"><div style="width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff8,#e8d890 40%,#000 120%);box-shadow:0 0 36px #e8d890"></div><div class=serif style="font-size:64px;font-weight:900;color:#f0e2bd">合金</div></div>',
       1000, 350, L=0, o=2.0, fx="pop"),
     P(STAMP.format("説明だけの変更"), 1180, 560, L=0, o=3.6, fx="zoom", pulse=True),
     plq("左側 ＝ プレフィックスだけ取り除く", 110, 640, 760, L=1, o=0.3, fx="left"),
     plq("右側 ＝ サフィックスだけ取り除く", 110, 770, 760, L=1, o=1.6, fx="left"),
     src("#1355")],
    still_line=(1, 2.5),
)

# ---------------- 章 6 ジュエルのエモーション ----------------
S6_DOOR = Slide(
    "6-01-door", "", "",
    [("m", "6 つ目はジュエルのエモーション。ジュエルに MOD を付けるカレンシーが 7 つ変わるわ。", "章の扉"),
     ("z", "タイムロストジュエルって？", "ジュエルのアイコンが並ぶ"),
     ("m", "効く範囲の「半径」を持つジュエルよ。", "半径の円")],
    door("⑥", "ジュエルのエモーション", "ジュエルに付ける MOD が 7 つ変わる")
    + [ic(RUBY, 130, 200, 780, L=1, o=0.2, fx="spin"), ic(EMER, 130, 360, 780, L=1, o=0.5, fx="spin"),
       ic(SAPH, 130, 520, 780, L=1, o=0.8, fx="spin"), ic(TLJ, 130, 1180, 780, L=1, o=1.1, fx="spin"),
       P('<div style="width:260px;height:260px;border-radius:50%;border:5px dashed #c9a95a;box-shadow:0 0 40px rgba(217,164,65,.5)"></div>', 1115, 715, L=2, o=0.3, fx="zoom", pulse=True)],
    tail=1.6,
)


def ba(icon: str, name: str, before: str, after: str, *, extra: list | None = None, y: int = 540, t1: float = 1.2, t2: float = 0.3) -> list:
    """エモーションの絵 (2 幕): 行 0 = 前の帯が出て大きな ✕、行 1 = 今の帯。"""
    return [
        ic(icon, 230, 130, 270, L=0, o=0.2, fx="spin"),
        P(f'<div class=big style="font-size:60px">{name}</div>', 400, 330, 1400, L=0, o=0.6, fx="right"),
        P(f'<div class=plq style="font-size:46px;opacity:.9;color:#b3a891;border-color:#5a4e30;position:relative;padding-top:34px"><span class=tag style="top:-26px;left:20px">前</span>{before}</div>',
          110, y, 1700, L=0, o=t1, fx="left"),
        xmark(1640, y - 30, 190, 170, L=0, o=t1 + 2.4),
        P(f'<div class=plq style="font-size:50px;border-color:#ffd777;background:linear-gradient(90deg,#4a3410,#8a6a22);position:relative;padding-top:34px"><span class="tag now" style="top:-26px;left:20px">今</span>{after}</div>',
          110, y + 220, 1700, L=1, o=t2, fx="right", pulse=True),
    ] + (extra or [])


def em(sid: str, head: str, l0: str, l1: str, parts: list, what0: str = "【前の動き】前の帯 → 大きな ✕") -> Slide:
    return Slide(sid, "⑥ ジュエルのエモーション", head, [("m", l0, what0), ("m", l1, "【今の動き】今の帯")], parts, still_line=(1, 2.2))


S6_MEL1 = em("6-02-mel1", "古代の強力な液化した憂鬱は、半径が<em>「大」</em>に",
             "古代の強力な液化した憂鬱は、前は半径を「特大」に引き上げていたの。", "今は、半径を「大」に引き上げるわ。",
             ba(TLJ, "古代の強力な液化した憂鬱", "半径を「特大」に引き上げる", "半径を「大」に引き上げる") + [src("#1373")])

S6_MEL2 = em("6-03-mel2", "同じ憂鬱に、<em>25% 減少</em>の欠点が付く",
             "同じ憂鬱は、前は欠点なしで、半径を大に引き上げていたの。", "今は、範囲内の小さなパッシブスキルの効果が 25% 減少するわ。",
             ba(TLJ, "古代の強力な液化した憂鬱", "半径を大に引き上げる (効果の減少なし)", "半径を大に引き上げ、範囲内の小さなパッシブスキルの効果が <span style='color:#ff7a6a'>25% 減少</span>") + [src("#1463")])

S6_DESP_E = em("6-04-despair-emerald", "古代の液化した絶望 (エメラルド)",
               "古代の液化した絶望をエメラルドに使うと、前はアタックのクリティカルヒット率が付いたの。", "今は、状態異常の大きさの増加が付くわ。",
               ba(EM + "TimelostDistilledDespair", "古代の液化した絶望 → エメラルドのジュエル", "アタックのクリティカルヒット率", "状態異常の大きさの増加",
                  extra=[ic(EMER, 150, 1650, 260, L=0, o=0.8, fx="left")]) + [src("#1459")])

S6_DESP_S = em("6-05-despair-sapphire", "古代の液化した絶望 (サファイア)",
               "サファイアに使うと、前はスペルのクリティカルヒット率が付いたの。", "今は、スキル効果持続時間の増加よ。",
               ba(EM + "TimelostDistilledDespair", "古代の液化した絶望 → サファイアのジュエル", "スペルのクリティカルヒット率", "スキル効果持続時間の増加",
                  extra=[ic(SAPH, 150, 1650, 260, L=0, o=0.8, fx="left")]) + [src("#1460")])

S6_FEAR = em("6-06-fear", "濃縮された液化した恐怖は、どのジュエルも<em>クリティカルヒットダメージ</em>",
             "濃縮された液化した恐怖は、前はウォークライスピードや、アタック・スペルのクリティカルヒットダメージに分かれていたの。",
             "今は、すべてのジュエルでクリティカルヒットダメージよ。",
             ba(EM + "ConcentratedDistilledFear", "濃縮された液化した恐怖", "ウォークライスピード / アタックの・スペルのクリティカルヒットダメージ", "すべてのジュエルで クリティカルヒットダメージ",
                extra=[ic(RUBY, 110, 1480, 270, L=0, o=0.8, fx="left"), ic(EMER, 110, 1600, 270, L=0, o=1.1, fx="left"), ic(SAPH, 110, 1720, 270, L=0, o=1.4, fx="left")]) + [src("#1461")])

S6_FEAR_A = em("6-07-fear-ancient", "古代の濃縮された液化した恐怖も、同じく<em>クリティカルヒットダメージ</em>",
               "古代の濃縮された液化した恐怖も、前はウォークライスピードや、アタック・スペルのクリティカルヒットダメージに分かれていたの。",
               "今は、すべてのジュエルでクリティカルヒットダメージよ。",
               ba(EM + "TimelostConcentratedDistilledFear", "古代の濃縮された液化した恐怖", "ウォークライスピード / アタックの・スペルのクリティカルヒットダメージ", "すべてのジュエルで クリティカルヒットダメージ",
                  extra=[ic(TLJ, 150, 1650, 260, L=0, o=0.8, fx="left")]) + [src("#1462")])

S6_CONTEMPT = Slide(
    "6-08-contempt", "⑥ ジュエルのエモーション", "軽蔑の「+1」は、<em>フラクチャー MOD</em> 扱いに",
    [("m", "古代の液化した軽蔑たちが与える「プレフィックス・サフィックスを +1 付けられる」MOD は、前は普通の MOD だったの。", "【前の動き】普通の MOD の札 → 大きな ✕"),
     ("m", "今は、フラクチャー MOD 扱い。固定されるわ。", "【今の動き】光って錠が掛かる")],
    [ic(TLJ, 230, 130, 270, L=0, o=0.2, fx="spin"),
     P('<div class=big style="font-size:54px">古代の強力な液化した軽蔑<br>古代の液化した軽蔑</div>', 400, 290, 1400, L=0, o=0.6, fx="right"),
     card("ジュエル (レア)", [("プレフィックスの MOD を +1", "m"), ("サフィックスの MOD を +1", "m")], 110, 540, 800, old=True, L=0, o=2.0, fx="left"),
     P(TG_OLD, 134, 510, L=0, o=2.3),
     xmark(200, 560, 600, 320, L=0, o=5.0),
     card("ジュエル (レア)", [dict(old=("プレフィックスの MOD を +1", "m"), new=("プレフィックスの MOD を +1", "g"), L=1, o=0.8, lock=True),
                            dict(old=("サフィックスの MOD を +1", "m"), new=("サフィックスの MOD を +1", "g"), L=1, o=1.3, lock=True)],
          1080, 540, 760, L=1, o=0.1, fx="right"),
     P(TG_NEW, 1104, 510, L=1, o=0.4, fx="zoom"),
     src("#1464")],
    still_line=(1, 2.8),
)

SLIDES = [S4_DOOR, S4_ORB, S4_DESEC, S4_BREACH, S5_DOOR, S5_CELESTIAL, S5_SWIFT, S5_OMEN,
          S6_DOOR, S6_MEL1, S6_MEL2, S6_DESP_E, S6_DESP_S, S6_FEAR, S6_FEAR_A, S6_CONTEMPT]

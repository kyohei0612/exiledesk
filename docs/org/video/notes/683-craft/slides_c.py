"""章 7〜9: 品質・ルーン・小ネタ・まとめ。"""

from anim_kit import P, arrow, big, cap, card, door, ic, lock, note, plq, src, xmark
from anim_lib import Slide
from slides_a import TG_NEW, TG_OLD, orb

S7_DOOR = Slide("7-01-door", "", "", [("m", "7 つ目は品質とルーン。品質の上限と、ルーンの固定よ。", "章の扉")],
                door("⑦", "品質・ルーン", "品質の上限と、ルーンの固定", ["rune__Astrid's Creativity"]), tail=1.6)


def bar(label: str, pct: int, y: int, color: str, **kw) -> str:
    """品質のゲージ (100% = 1500px の 60% 目盛り)。"""
    w = int(1500 * pct / 60)
    inner = (f'<div class=serif style="font-size:44px;font-weight:900;color:#b08d45;margin-bottom:6px">{label}</div>'
             f'<div style="width:1500px;height:70px;border:4px solid #5e4e2b;background:#120d09;position:relative">'
             f'<div style="width:{w}px;height:100%;background:{color};box-shadow:0 0 30px {color}"></div>'
             f'<div class=serif style="position:absolute;left:{w + 20}px;top:6px;font-size:52px;font-weight:900;color:#fff1b8;text-shadow:0 3px 0 #000">{pct}%</div></div>')
    return P('<div style="padding-bottom:20px">' + inner + '</div>', 110, y, **kw)


S7_QUALITY = Slide(
    "7-02-quality", "⑦ 品質・ルーン", "品質の上限が 40% から <em>50%</em> に",
    [("m", "前は、アイテムの品質の上限は 40% だったの。", "【前の動き】上限のゲージが 40% まで伸びて止まる → 大きな ✕"),
     ("m", "今は、50% まで上がるわ。", "【今の動き】ゲージが 50% まで伸びる"),
     ("m", "この上限は、アイテム自身の品質だけにかかるの。ほかの出どころから与えられる品質には、かからないわ。", "「自身の品質」「ほかの出どころ」の 2 つの札")],
    [bar("前の上限", 40, 300, "#7c746a", L=0, o=0.4, fx="wipe", d=1.2),
     xmark(1650, 300, 200, 180, L=0, o=2.2),
     bar("今の上限", 50, 510, "#d9a441", L=1, o=0.2, fx="wipe", d=1.2, pulse=True),
     plq("アイテム自身の品質 ＝ 上限 50%", 110, 730, 1000, L=2, o=0.4, fx="left"),
     plq("ほかの出どころから与えられる品質 ＝ この上限は、かからない", 110, 850, 1700, L=2, o=2.6, fx="left"),
     src("#1499")],
    still_line=(2, 4.8),
)

S7_RUNE = Slide(
    "7-03-astrid", "⑦ 品質・ルーン", "アストリッドの創造性のルーンは<em>ソケット固定</em>",
    [("m", "アストリッドの創造性のルーンは、ソケット固定になったわ。", "ルーンがソケットに入り、錠が掛かる"),
     ("z", "ソケット固定って？", "（間）"),
     ("m", "詳しい中身は、まだ出ていないの。実装が楽しみですね。", "青い枠")],
    [P('<div style="width:380px;height:380px;border-radius:50%;border:12px solid #6b5230;background:radial-gradient(#050303,#1a1410);box-shadow:inset 0 0 50px #000,0 0 60px rgba(217,164,65,.4)"></div>', 300, 280, L=0, o=0.2, fx="zoom"),
     ic("rune__Astrid's Creativity", 280, 350, 330, L=0, o=1.2, fx="down"),
     P(lock(130), 560, 560, L=0, o=2.8, fx="down"),
     big("アストリッドの<br>創造性のルーン", 900, 330, 920, L=0, o=1.0, fx="right"),
     cap("ソケット固定", 900, 600, 800, L=0, o=3.2, fx="up"),
     note("固定の中身は、まだ出ていません。実装が楽しみですね", L=2, o=0.3, fx="up"), src("#1366")],
    still_line=(2, 1.5),
)

S8_DOOR = Slide("8-01-door", "", "", [("m", "8 つ目は小ネタ。4 つ、さらっといくわ。", "章の扉")],
                door("⑧", "小ネタ", "創世の木・聖別・ベンチ・フードの者"), tail=1.6)

AM = "Amulets_Basetypes_{}Amulet"
S8_GENESIS = Slide(
    "8-02-genesis", "⑧ 小ネタ", "創世の木のアミュレットは、<em>ノーマルとは限らない</em>",
    [("m", "創世の木から作る、嘆き・前兆・不在・コロナのアミュレット。前は必ずノーマルだったの。", "【前の動き】4 つのアミュレット → 白の札だけ → 大きな ✕"),
     ("m", "今は、ノーマルとは限らないわ。", "【今の動き】白・青・黄の札が出る"),
     ("z", "どのくらいの確率なのだ？", "（間）"),
     ("m", "それは、まだ出ていないの。実装が楽しみですね。", "青い枠")],
    [*[ic(AM.format(n), 170, 130 + i * 230, 290, L=0, o=0.3 + i * 0.4, fx="spin") for i, n in enumerate(["Lament", "Portent", "Absent", "Corona"])],
     card("アミュレット", [("ノーマル (MOD なし)", "w")], 110, 560, 700, old=True, L=0, o=3.0, fx="left"),
     P(TG_OLD, 134, 530, L=0, o=3.4),
     xmark(190, 590, 520, 180, L=0, o=5.0),
     card("アミュレット", [("ノーマル", "w"), ("マジック", "m"), ("レア", "g")], 1000, 560, 700, L=1, o=0.1, fx="right"),
     P(TG_NEW, 1024, 530, L=1, o=0.4, fx="zoom"),
     note("出る確率は、まだ出ていません。実装が楽しみですね", L=3, o=0.3, fx="up"), src("#1493")],
    still_line=(2, 0.5),
)


def range_bar(label: str, lo: int, hi: int, y: int, color: str, **kw) -> str:
    """60%〜140% の目盛りの上に lo〜hi の帯。"""
    x0 = int((lo - 60) / 80 * 1500)
    w = int((hi - lo) / 80 * 1500)
    inner = (f'<div class=serif style="font-size:42px;font-weight:900;color:#b08d45;margin-bottom:6px">{label}</div>'
             f'<div style="width:1500px;height:64px;border:4px solid #5e4e2b;background:#120d09;position:relative">'
             f'<div style="position:absolute;left:{x0}px;width:{w}px;height:100%;background:{color};box-shadow:0 0 28px {color}"></div>'
             f'<div class=serif style="position:absolute;left:{x0 - 4}px;top:68px;font-size:44px;font-weight:900;color:#fff1b8">{lo}%</div>'
             f'<div class=serif style="position:absolute;left:{x0 + w - 70}px;top:68px;font-size:44px;font-weight:900;color:#fff1b8">{hi}%</div></div>')
    return P('<div style="padding-bottom:90px">' + inner + '</div>', 200, y, **kw)


S8_SANCT = Slide(
    "8-03-sanctification", "⑧ 小ネタ", "聖別の幅は <em>78〜122%</em> が正しい",
    [("m", "聖別すると、前は MOD の値が元の 80%〜120% の間でしか変わっていなかったの。", "【前の動き】帯が 80%〜120% に伸びる → 大きな ✕"),
     ("m", "今は、本来の 78%〜122% の間で変わるわ。バグが直ったの。", "【今の動き】帯が 78%〜122% に伸びる"),
     ("z", "上と下に、少し広がるのだな。", "帯が左右に広がる")],
    [ic("OmenofSanctification", 150, 1560, 240, L=0, o=0.2, fx="spin"), ic("divine", 150, 1720, 240, L=0, o=0.5, fx="spin"),
     P(TG_OLD, 134, 270, L=0, o=0.8), range_bar("前 (バグ)", 80, 120, 330, "#7c746a", L=0, o=1.0, fx="wipe", d=1.0),
     xmark(1500, 330, 280, 200, L=0, o=3.8),
     P(TG_NEW, 134, 560, L=1, o=0.1, fx="zoom"), range_bar("今 (正しい幅)", 78, 122, 620, "#d9a441", L=1, o=0.3, fx="wipe", d=1.0, pulse=True),
     cap("上と下に、少し広がる", 200, 840, 900, L=2, o=0.3, fx="up"),
     src("#1701")],
    still_line=(2, 0.8),
)

S8_BENCH = Slide(
    "8-04-bench", "⑧ 小ネタ", "リフォージングベンチは<em>フォージマスターズベンチ</em>に",
    [("m", "前の名前は、リフォージングベンチ。", "【前の名前】名前の札 → 大きな ✕"),
     ("m", "今は、フォージマスターズベンチ。名前が変わったと書かれているだけよ。", "【今の名前】新しい名前の札、「名前の変更」のスタンプ")],
    [P(TG_OLD, 134, 300, L=0, o=0.4), plq("リフォージングベンチ", 110, 350, 1000, L=0, o=0.5, fx="left"),
     xmark(1150, 310, 320, 230, L=0, o=2.4),
     P(TG_NEW, 134, 640, L=1, o=0.2, fx="zoom"),
     P('<div class=plq style="font-size:64px;border-color:#ffd777;background:linear-gradient(90deg,#4a3410,#8a6a22)">フォージマスターズベンチ</div>', 110, 690, 1300, L=1, o=0.3, fx="right", pulse=True),
     P('<div class=serif style="font-size:60px;font-weight:900;color:#ff9a8a;border:4px solid #a8261a;background:rgba(80,20,14,.7);padding:6px 30px;transform:rotate(-6deg);text-shadow:0 3px 0 #000">名前の変更</div>', 1420, 440, L=1, o=1.6, fx="zoom", pulse=True),
     src("#1590")],
    still_line=(1, 2.5),
)

GEM = "Uncut_Skill_Gem_gem"
S8_HOODED = Slide(
    "8-05-hooded", "⑧ 小ネタ", "フードの者が、ゴールドで<em>ジェムを作り直す</em>",
    [("m", "フードの者が、ゴールドと引き換えに、スキルジェムとサポートジェムを作り直してくれるようになったわ。", "ゴールド → ジェム"),
     ("m", "同じ種類・レベルのアンカットジェムに戻してくれるの。アンカットジェムで作れないジェムは、作り直せないわ。", "ジェム → アンカットジェム、「作り直せない」の札")],
    [plq("フードの者", 110, 300, 440, L=0, o=0.3, fx="left"),
     P('<div style="width:120px;height:120px;border-radius:50%;background:radial-gradient(circle at 35% 30%,#fff3b0,#e0b25b 45%,#6a4a16);border:5px solid #3a2a0c;box-shadow:0 0 30px #d9a441"></div>', 640, 300, L=0, o=1.4, fx="spin"),
     P('<div class=serif style="font-size:54px;font-weight:900;color:#ffd36b;text-shadow:0 3px 0 #000">ゴールド</div>', 790, 330, L=0, o=1.8, fx="up"),
     ic("SkillGemElectrocutingArrow_gem", 220, 1150, 280, L=0, o=3.0, fx="spin"),
     arrow(1400, 340, L=1, o=0.2),
     ic(GEM, 220, 1560, 280, L=1, o=0.8, fx="spin"),
     cap("同じ種類・レベルの<br>アンカットジェムに戻す", 110, 560, 1000, L=1, o=1.6, fx="up"),
     P('<div class=serif style="font-size:48px;font-weight:900;color:#ff9a8a;border:3px solid #a8261a;background:rgba(80,20,14,.7);padding:10px 22px;text-shadow:0 3px 0 #000">アンカットジェムで作れないジェムは<br>作り直せない</div>', 110, 780, 1100, L=1, o=4.2, fx="right"),
     src("#807")],
    still_line=(1, 5.5),
)

S9_END = Slide(
    "9-01-summary", "⑨ まとめ", "",
    [("m", "これで 23 個、全部よ。新しい素材や、新しい MOD の中身は、まだ分からない所が多いわ。", "9 つの章のアイコンが並ぶ"),
     ("z", "実装が楽しみなのだ！", "「実装が楽しみですね」が大きく光る"),
     ("m", "ExileDesk も、発売後に合わせて直していくわね。", "ExileDesk のアイコンと札")],
    [P('<div class=serif style="text-align:center;font-size:84px;font-weight:900;color:#f0e2bd;text-shadow:0 4px 0 #000,0 0 40px rgba(200,120,40,.5)">クラフト編 まとめ</div>', 0, 110, 1920, L=0, o=0.1, fx="down"),
     *[ic(k, 150, 190 + i * 200, 300, L=0, o=0.8 + i * 0.4, fx="spin") for i, k in enumerate(
         ["fracture", "Belts_Basetypes_Belt01", "chaos", "exalt", "OmenofSinistralCrystallisation", "Jewels_TimelostDiamondJewel", "rune__Astrid's Creativity", "divine"])],
     P('<div class=serif style="text-align:center;font-size:130px;font-weight:900;color:#ffd36b;text-shadow:0 5px 0 #000,0 0 60px #d9a441">実装が楽しみですね</div>', 0, 520, 1920, L=1, o=0.2, fx="zoom", pulse=True),
     ic("exiledesk_icon_512", 150, 560, 790, L=2, o=0.3, fx="spin"),
     P('<div class=plq style="font-size:50px">ExileDesk は発売後に合わせて直します</div>', 740, 810, 1100, L=2, o=0.8, fx="right")],
    still_line=(1, 1.5),
)

SLIDES = [S7_DOOR, S7_QUALITY, S7_RUNE, S8_DOOR, S8_GENESIS, S8_SANCT, S8_BENCH, S8_HOODED, S9_END]

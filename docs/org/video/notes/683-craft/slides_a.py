"""章 0〜3: つかみ・新しいクラフト・新しい MOD・フラックス。台詞 z = ずんだもん、m = めたん。
行の長さ = 文字数 ÷ 6.7 字/秒 (実測 400 字/分)。部品は「行 L の o 秒後」で出す。"""

from anim_kit import P, arrow, big, cap, card, door, ic, mystery, note, plq, src, xmark
from anim_lib import Slide

MACE = "Weapons_OneHandWeapons_OneHandMaces_Basetypes_1HMace01"
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'


def orb(color: str, label: str, x: int, y: int = 235, **kw) -> str:
    """色つきの玉 (フラックス・合金。アイコンが無いので自作)。"""
    inner = (f'<div style="display:flex;align-items:center;gap:16px"><div style="width:78px;height:78px;border-radius:50%;'
             f'background:radial-gradient(circle at 35% 30%,#fff8,{color} 40%,#000 120%);box-shadow:0 0 28px {color}"></div>'
             f'<div class=serif style="font-size:40px;font-weight:900;color:#f0e2bd">{label}</div></div>')
    return P(inner, x, y, **kw)


S0_TITLE = Slide(
    "0-01-title", "", "",
    [("z", "PoE2 1.0.0 のパッチノートが出たのだ！ クラフトが変わるのだ？", "題が入り、クラフトのアイコンが飛び込む"),
     ("m", "ええ。クラフトの変更を 23 個、初心者向けに選んだわ。", "「初心者向けに 23 個」が弾む")],
    [P('<div class=serif style="text-align:center;font-size:52px;color:#b08d45;letter-spacing:8px">PoE2 1.0.0 パッチノート</div>', 0, 210, 1920, L=0, fx="down"),
     P('<div class=serif style="text-align:center;font-size:200px;font-weight:900;color:#f0e2bd;text-shadow:0 5px 0 #000,0 0 50px rgba(217,164,65,.6)">クラフト編</div>', 0, 300, 1920, L=0, o=0.4, fx="zoom", d=0.9),
     *[ic(k, 170, 330 + i * 250, 620, L=0, o=1.2 + i * 0.35, fx="spin") for i, k in
       enumerate(["fracture", "chaos", "exalt", "divine", "OmenofSinistralCrystallisation"])],
     P('<div class=serif style="text-align:center;font-size:76px;font-weight:900;color:#ffd36b;text-shadow:0 3px 0 #000">初心者向けに <span style="color:#e0503a;font-size:110px">23</span> 個</div>', 0, 840, 1920, L=1, o=0.2, fx="pop")],
    still_line=(1, 1.5),
)

_toc = ["新しいクラフト", "新しい MOD", "フラックス", "フラクチャーまわり", "合金", "ジュエルのエモーション", "品質・ルーン", "小ネタ", "まとめ"]
S0_TOC = Slide(
    "0-02-toc", "今日の流れ", "23 個を 9 つに分けて見ます",
    [("z", "23 個も、覚えられないのだ…", "目次の札が順に出る"),
     ("m", "9 つに分けるわ。出どころはパッチノートだけ。分からない所は「実装が楽しみですね」で流すわね。", "青い枠が出る")],
    [plq(t, 110 + (i // 5) * 900, 250 + (i % 5) * 120, 800, num="①②③④⑤⑥⑦⑧⑨"[i], L=0, o=0.2 + i * 0.3, fx="left" if i < 5 else "right", pulse=True)
     for i, t in enumerate(_toc)]
    + [note("出どころは パッチノート だけ。まだ出ていない所は「実装が楽しみですね」", L=1, o=2.0, fx="up"), src("#683")],
)

S1_DOOR = Slide("1-01-door", "", "", [("m", "1 つ目。新しいクラフトよ。", "章の扉が拡大して入る")],
                door("①", "新しいクラフト", "城の宝物庫から出る新素材", ["fracture"]), tail=1.6)

S1_TREASURY = Slide(
    "1-02-treasury", "① 新しいクラフト", "城を征服すると<em>宝物庫</em>が見つかる",
    [("m", "城を征服すると宝物庫が見つかって、新しいクラフト素材がよく見つかるわ。", "城 → 宝物庫 → ゴールド・アイテム → 「？」の素材の順に出る"),
     ("z", "名前や、落ちる率は？", "「？」が揺れる"),
     ("m", "まだ出ていないの。実装が楽しみですね。", "青い枠")],
    [plq("城を征服", 110, 300, 330, L=0, o=0.1, fx="left"), arrow(450, 270, L=0, o=0.7),
     plq("宝物庫", 600, 300, 330, L=0, o=1.1, fx="pop"), arrow(940, 270, L=0, o=1.7),
     plq("山積みのゴールド<br>役立つアイテム", 1090, 270, 720, L=0, o=2.1, fx="right"),
     *[ic(k, 120, 1190 + i * 150, 440, L=0, o=2.6 + i * 0.25, fx="spin") for i, k in enumerate(["exalt", "chaos", "divine"])],
     P(mystery(210), 250, 640, L=0, o=3.4, fx="zoom", pulse=True),
     big("新しい種類の<br><b>クラフト素材</b>", 650, 650, 900, L=0, o=3.9, fx="right"),
     P(mystery(120), 1560, 610, L=1, o=0.0, fx="shake"),
     note("素材の名前・落ちる率は、まだ出ていません。実装が楽しみですね", L=2, o=0.2, fx="up"), src("#17")],
    still_line=(2, 1.0),
)

_rows = [("MOD 1", "m"), ("MOD 2", "m"),
         dict(old=("要らない MOD", "r"), new=("フラクチャー MOD", "g"), L=1, o=1.0, lock=True), ("MOD 4", "m")]
S1_FRACTURE = Slide(
    "1-03-fracture", "① 新しいクラフト", "新素材で、要らない <em>MOD</em> を入れ替える",
    [("z", "その素材は何をするのだ？", "「？」の影絵が出る"),
     ("m", "装備を作り直す素材。要らない MOD を、ランダムなフラクチャー MOD に置き換えるの。", "「前」の札 → 要らない MOD が崩れる → 光るフラクチャー MOD、前 → 今、アイコンが飛び込む"),
     ("z", "MOD とフラクチャーって何なのだ？", "言葉の説明が出る"),
     ("m", "一度付くと、他のクラフトをしても消えずに装備に固定される MOD よ。", "鎖が巻かれ、錠が落ち、枠が光る"),
     ("m", "何回使えるかは、まだ出ていないの。実装が楽しみですね。", "青い枠")],
    [card("装備 (レア)", _rows, 110, 290, 700, L=1, o=0.2, fx="left"),
     P(TG_OLD, 134, 260, L=1, o=0.6, fx="pop", out_L=1, out_o=2.9),
     P(TG_NEW, 134, 260, L=1, o=3.0, fx="zoom"),
     P(mystery(150), 1500, 300, L=0, o=0.2, fx="zoom", out_L=1, out_o=0.2),
     big("新しい素材で<br>要らない MOD を", 980, 300, 840, L=1, o=0.5, fx="right", out_L=2),
     big("<b>ランダムな<br>フラクチャー MOD</b> に<br>置き換え", 980, 520, 840, L=1, o=2.4, fx="right", out_L=2),
     ic("fracture", 230, 1500, 690, L=1, o=3.4, fx="spin", out_L=4),
     big("<b>MOD</b><br>＝ 装備の能力の 1 行", 980, 300, 840, L=2, o=0.3, fx="up", out_L=3),
     big("<b>フラクチャー MOD</b><br>＝ 消えずに固定される MOD", 980, 560, 840, L=2, o=1.4, fx="up", out_L=3),
     cap("他のクラフトをしても、<br>消えずに装備に固定", 980, 320, 840, L=3, o=0.5, fx="up"),
     P('<div class=chain style="position:relative;height:470px"></div>', 96, 280, 18, L=3, o=2.2, fx="wipe"),
     P('<div class=chain style="position:relative;height:470px"></div>', 806, 280, 18, L=3, o=2.5, fx="wipe"),
     note("何回使えるかも、詳細はまだ。実装が楽しみですね", L=4, o=0.3, fx="up"), src("#17")],
    still_line=(3, 3.6),
)

S2_DOOR = Slide("2-01-door", "", "", [("m", "2 つ目は新しい MOD。武器とベルトに増えるわ。", "章の扉")],
                door("②", "新しい MOD", "武器とベルトに新しい行が増える"), tail=1.6)

S2_WEAPON = Slide(
    "2-02-weapon", "② 新しい MOD", "武器に、新しいサフィックスが <em>18 個</em>",
    [("m", "武器に付く新しいサフィックスの MOD が 18 個増えるわ。", "武器のアイコン、サフィックスの新しい行、「+18」"),
     ("z", "サフィックスって？", "（間）"),
     ("m", "プレフィックスとサフィックスという、2 種類の枠の 1 つよ。", "2 つの枠の名前が出る"),
     ("m", "中身はまだ出ていないの。実装が楽しみですね。候補が増えるから、狙った MOD は出にくくなるかも。", "青い枠、注意の一言")],
    [ic(MACE, 320, 120, 330, L=0, o=0.2, fx="left"),
     card("武器 (レア)", [("プレフィックス MOD", "m"), ("プレフィックス MOD", "m"), ("サフィックス MOD", "m"),
                        ("新サフィックス × 18", "g", 0, 1.3)], 520, 290, 760, L=0, o=0.4, fx="up"),
     P('<div class=serif style="font-size:230px;font-weight:900;color:#ffd36b;text-shadow:0 0 40px #d9a441,0 5px 0 #000">+18</div>', 1330, 300, L=0, o=1.8, fx="zoom", pulse=True),
     plq("プレフィックス", 1330, 590, 440, L=2, o=0.3, fx="right"), plq("サフィックス", 1330, 695, 440, L=2, o=1.2, fx="right", pulse=True),
     cap("候補が増える ＝ 狙いは出にくくなるかも", 520, 815, 1250, L=3, o=3.6, fx="up"),
     note("18 個の中身は、まだ出ていません。実装が楽しみですね", L=3, o=0.3, fx="up"), src("#1438")],
    still_line=(3, 4.4),
)

S2_BELT = Slide(
    "2-03-belt", "② 新しい MOD", "ベルトに、新しい<em>プレフィックス</em>",
    [("m", "ベルトに付く新しいプレフィックスも増えるわ。最高ティアで「フラスコは毎秒フラスコチャージ +0.56〜0.62」。", "ベルトのアイコン、新しい行、フラスコのアイコンと光る数字"),
     ("z", "ティアって？", "（間）"),
     ("m", "MOD の強さの段階よ。ほかの段の数字は、まだ出ていないの。実装が楽しみですね。", "青い枠")],
    [ic("Belts_Basetypes_Belt01", 330, 110, 330, L=0, o=0.2, fx="left"),
     card("ベルト (レア)", [("MOD 1", "m"), ("MOD 2", "m"), ("新プレフィックス (最高ティア)", "g", 0, 1.0)], 500, 290, 1180, L=0, o=0.5, fx="up"),
     ic("Flasks_Basetypes_FlaskLife01", 200, 520, 650, L=0, o=3.2, fx="spin"),
     P('<div class=serif style="font-size:56px;font-weight:900;color:#ffd36b;line-height:1.35;text-shadow:0 3px 0 #000">フラスコは毎秒<br>フラスコチャージ <span style="font-size:74px;color:#fff1b8">+0.56〜0.62</span></div>', 780, 690, 1000, L=0, o=3.8, fx="right", pulse=True),
     note("ほかのティアの数字は、まだ出ていません。実装が楽しみですね", L=2, o=1.5, fx="up"), src("#1475")],
    still_line=(2, 3.0),
)

S3_DOOR = Slide("3-01-door", "", "", [("m", "3 つ目はフラックス。一番大きな変更よ。", "章の扉")],
                door("③", "フラックス", "一番大きな変更"), tail=1.6)

S3_FLUX = Slide(
    "3-02-flux", "③ フラックス", "フラックスは<em>「1 つだけ」</em>変える道具に",
    [("z", "フラックスって？", "（間）"),
     ("m", "冷却・火炎・雷撃・虚無があって、装備の耐性 MOD を、その属性の耐性に変えるカレンシーよ。", "4 つの玉が順に出る"),
     ("m", "前は、冷却フラックスで、付いている火と雷の耐性が全部、冷気耐性に変わっていたの。", "【前の動き】2 行とも冷気耐性に変わる → 大きな ✕"),
     ("m", "今は、ランダムな MOD が 1 つだけ。しかも、同じ種類は 2 つ作れなくなったわ。", "【今の動き】1 行だけ変わる → 2 回目は ✕ の札"),
     ("m", "耐性以外も変わるかは、まだ出ていないの。実装が楽しみですね。", "青い枠")],
    [orb("#4aa3ff", "冷却", 110, L=1, o=0.5, fx="pop"), orb("#ff5a3a", "火炎", 480, L=1, o=1.5, fx="pop"),
     orb("#ffd84a", "雷撃", 850, L=1, o=2.6, fx="pop"), orb("#a05cff", "虚無", 1220, L=1, o=3.6, fx="pop"),
     card("装備 (レア)", [dict(old=("火耐性 +#%", "m"), new=("冷気耐性 +#%", "m"), L=2, o=1.2, lock=False),
                        dict(old=("雷耐性 +#%", "m"), new=("冷気耐性 +#%", "m"), L=2, o=1.8, lock=False), ("ほかの MOD", "d")],
          110, 430, 640, L=2, o=0.0, fx="left"),
     P(TG_OLD, 134, 400, L=2, o=0.3, fx="pop"),
     xmark(190, 440, 480, 380, L=2, o=3.4),
     card("装備 (レア)", [("火耐性 +#%", "m"), dict(old=("雷耐性 +#%", "m"), new=("冷気耐性 +#%", "m"), L=3, o=1.0, lock=False), ("ほかの MOD", "d")],
          1000, 430, 640, L=3, o=0.0, fx="right"),
     P(TG_NEW, 1024, 400, L=3, o=0.3, fx="zoom"),
     P('<div class=serif style="font-size:46px;font-weight:900;color:#ff7a6a;text-shadow:0 3px 0 #000"><span style="font-size:70px">✕</span> 同じ種類は 2 つ作れない</div>', 1000, 790, 800, L=3, o=2.6, fx="zoom", pulse=True),
     note("耐性以外も対象かは、まだ出ていません。実装が楽しみですね", L=4, o=0.3, fx="up"), src("#1335")],
    still_line=(3, 3.2),
)

SLIDES = [S0_TITLE, S0_TOC, S1_DOOR, S1_TREASURY, S1_FRACTURE, S2_DOOR, S2_WEAPON, S2_BELT, S3_DOOR, S3_FLUX]

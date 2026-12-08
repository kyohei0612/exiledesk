"""1 章 新しいクラフト (script-v2.md の 1 章、23 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。o は台詞の中の言葉の所 (w(...)) で決める。字幕と顔に隠れる y 880 より下・左下には置かない。"""

from anim_kit import P, anvil, arrow, big, cap, card, chest, door, ic, lock, mark, plq, xmark
from slides_0 import stamp
from anim_lib import Slide, at_word

CH = "① 新しいクラフト"
MATS = ["conq_CrimsonIron", "conq_ScarletHide", "conq_VermilionGold"]
MACE = "Weapons_OneHandWeapons_OneHandMaces_Basetypes_1HMace01"
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'
MK = '<span style="display:inline-block;vertical-align:middle;margin-left:14px">{}</span>'


def mk(lines: list[tuple[str, str, str]], sid: str):
    """その絵の台詞の中の言葉の秒を返す関数 w(行, 言葉, lead) を作る。"""
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid: str, head: str, lines: list[tuple[str, str, str]], build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


S1_DOOR = Slide("1-01-door", "", "", [("m", "1 つ目は新しいクラフト。今回いちばん新しい要素よ。", "章の扉、素材 3 種が飛び込む")],
                door("①", "新しいクラフト", "城の宝物庫で見つかる新素材", MATS))

_castle = [("m", "1.0.0 では、エンドゲームで城を攻め落とせるようになるの。城を征服すると宝物庫が見つかって、ゴールドや役立つアイテムと一緒に、新しいクラフト素材がよく見つかるわ。",
            "城を攻め落とす → 宝箱 (宝物庫) → ゴールド・アイテム → 新しい素材 3 種"),
           ("z", "どんな素材なのだ？", "素材が光り「？」が弾む")]
S1_CASTLE = S("1-02-castle", "城を征服すると<em>宝物庫</em>が見つかる", _castle, lambda w: [
    plq("城を攻め落とす", 110, 300, 400, L=0, o=w(0, "城を攻め"), fx="left"),
    arrow(530, 265, L=0, o=w(0, "城を征服")),
    P(chest(220), 680, 250, L=0, o=w(0, "宝物庫", -0.3), fx="zoom", se="treasure"),
    plq("宝物庫", 670, 445, 240, L=0, o=w(0, "宝物庫", 0.2), fx="up"),
    arrow(950, 265, L=0, o=w(0, "ゴールド", -0.3)),
    plq("ゴールド<br>役立つアイテム", 1100, 270, 440, L=0, o=w(0, "ゴールド"), fx="right"),
    big("新しい<b>クラフト素材</b>が<br>よく見つかる", 110, 600, 900, L=0, o=w(0, "新しいクラフト素材"), fx="up", se="plaque"),
    *[ic(k, 160, 1080 + i * 220, 600, L=0, o=w(0, "新しいクラフト素材", 0.4 + i * 0.25), fx="spin", pulse=True) for i, k in enumerate(MATS)],
    P('<div class=big style="color:#e0b25b;font-size:120px">？</div>', 1720, 560, L=1, o=0.1, fx="pop")])

_frac = [("m", "装備に付いている要らない MOD を、ランダムなフラクチャー MOD に置き換える素材よ。", "前 → 要らない MOD が崩れる → 光るフラクチャー MOD、今"),
         ("z", "フラクチャー MOD って何なのだ？", "「フラクチャー MOD ＝ ？」"),
         ("m", "固定された MOD よ。あとで他のクラフトをしても、消えずに装備に残るわ。", "鎖が巻かれる、他の行が変わってもフラクチャーは残る")]
S1_FRAC = S("1-03-fracture", "要らない MOD を<em>フラクチャー MOD</em>に", _frac, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), ("MOD 2", "m"),
                       dict(old=("要らない MOD", "r"), new=("フラクチャー MOD", "g"), L=0, o=w(0, "ランダム"), lock=True), ("MOD 4", "m")],
         110, 290, 700, L=0, o=0.2, fx="left"),
    P(TG_OLD, 134, 260, L=0, o=0.5, fx="pop", out_L=0, out_o=w(0, "ランダム", 0.6)),
    P(TG_NEW, 134, 260, L=0, o=w(0, "ランダム", 0.9), fx="zoom"),
    ic(MATS[0], 150, 860, 330, L=0, o=w(0, "要らない"), fx="spin"),
    big("要らない MOD を<br><b>ランダムな<br>フラクチャー MOD</b> に", 1060, 300, 800, L=0, o=w(0, "ランダム", -0.4), fx="right", out_L=1),
    big("<b>フラクチャー MOD</b><br>＝ ？", 1060, 340, 800, L=1, o=0.2, fx="up", out_L=2),
    cap("固定された MOD<br>他のクラフトをしても消えない", 1000, 280, 860, L=2, o=0.3, fx="up", se="plaque"),
    P('<div class=chain style="position:relative;height:470px"></div>', 96, 280, 18, L=2, o=w(2, "消えずに"), fx="wipe"),
    P('<div class=chain style="position:relative;height:470px"></div>', 806, 280, 18, L=2, o=w(2, "消えずに", 0.3), fx="wipe"),
    card("他のクラフトの後", [("別の MOD", "w"), ("フラクチャー MOD", "g"), ("別の MOD", "w")], 1060, 500, 700,
         L=2, o=w(2, "他のクラフト"), fx="right"),
    P(lock(64), 1660, 660, L=2, o=w(2, "残る", -0.2), fx="down")])

_mats = [("m", "ゲームのデータを見ると、素材は 3 種類。武器と矢筒に使うクリムゾンアイアン、防具とベルトに使うスカーレットハイド、アミュレットと指輪に使うヴァーミリオンゴールドよ。",
          "3 つの枠に素材と使う装備が順に出る")]
_mat_cols = [("クリムゾンアイアン", "武器・矢筒", [MACE, "Quivers_Basetypes_QuiverBroadhead"], "クリムゾン"),
             ("スカーレットハイド", "防具・ベルト", ["Armours_BodyArmours_Basetypes_BodyStr01", "Belts_Basetypes_Belt01"], "スカーレット"),
             ("ヴァーミリオンゴールド", "アミュレット・指輪", ["Amulets_Basetypes_AmberAmulet", "Rings_Basetypes_GoldRing"], "ヴァーミリオン")]
_frame = ('<div style="width:520px;height:560px;border:4px solid #7a6535;background:linear-gradient(#1a1410e6,#0d0a08e6);'
          'box-shadow:0 0 0 3px #0b0807,0 0 0 5px #4a3d22,0 0 60px rgba(0,0,0,.9)"></div>')


def _mat_parts(w) -> list[str]:
    out = [P('<div class=serif style="font-size:40px;color:#b08d45">ゲームのデータ (poe2db) より</div>', 110, 205, L=0, o=0.2, fx="fade")]
    for i, (name, use, bases, key) in enumerate(_mat_cols):
        x, t = 110 + i * 590, w(0, key, -1.2)
        out += [P(_frame, x, 270, L=0, o=t, fx="pop"),
                ic(MATS[i], 170, x + 175, 290, L=0, o=t + 0.2, fx="zoom", pulse=True),
                P(f'<div class=serif style="text-align:center;font-size:44px;font-weight:900;color:#ffd36b">{name}</div>', x, 480, 520, L=0, o=t + 0.5, fx="up"),
                *[ic(b, 120, x + 120 + j * 160, 560, L=0, o=t + 0.8 + j * 0.15, fx="pop") for j, b in enumerate(bases)],
                P(f'<div style="text-align:center;font-size:38px;font-weight:700">{use}</div>', x, 700, 520, L=0, o=t + 1.1, fx="fade")]
    return out


S1_MATS = S("1-04-mats", "新しい素材は <em>3 種類</em>", _mats, _mat_parts)

_mark = [("m", "しかも、どの MOD を置き換えるかは自分で選べるの。選んだ MOD には「フォージマーク」という印が付くわ。", "行を選ぶ枠 → 印が付く → 「フォージマーク」の札"),
         ("z", "消す MOD を選べるのは、うれしいのだ！", "「選べる！」の判子")]
S1_MARK = S("1-05-mark", "どの MOD を置き換えるか<em>選べる</em>", _mark, lambda w: [
    card("装備 (レア)", [("MOD 1", "m"), ("要らない MOD", "r"), ("MOD 3", "m"), ("MOD 4", "m")], 110, 290, 800, L=0, o=0.2, fx="left"),
    P('<div style="width:772px;height:88px;border:5px solid #ffd36b;box-shadow:0 0 30px #ffd36b"></div>', 124, 472,
      L=0, o=w(0, "選べる"), fx="pop", pulse=True),
    P(mark(64), 800, 484, L=0, o=w(0, "フォージマーク", 0.3), fx="zoom"),
    ic(MATS[0], 140, 1000, 290, L=0, o=w(0, "どの"), fx="spin"),
    arrow(1170, 300, L=0, o=w(0, "選べる", 0.3)),
    P(mark(110), 1330, 300, L=0, o=w(0, "フォージマーク"), fx="zoom"),
    plq("フォージマーク", 1470, 315, 380, L=0, o=w(0, "フォージマーク", 0.4), fx="right", pulse=True),
    big("選んだ MOD に<br><b>印</b>が付く", 1000, 480, 860, L=0, o=w(0, "印", -0.2), fx="up"),
    stamp("選べる！", 1250, 700, 64, L=1, o=0.3, fx="zoom", d=0.45)])

_bench = [("m", "ここで出てくるのが、リフォージングベンチよ。", "金床と名前の札"),
          ("z", "何をする台なのだ？", "（間）"),
          ("m", "今は、同じベースの未鑑定の装備を 3 つ入れると、新しい装備が 1 つ出てくる台。ウェイストーンや触媒を、3 つで 1 つに変えることもできるわ。", "装備 3 つ → 1 つ、ウェイストーン・触媒 3 つ → 1 つ"),
          ("m", "1.0.0 で、この台の名前がフォージマスターズベンチに変わるの。", "名前の札に ✕ → 新しい名前")]
_body = "Armours_BodyArmours_Basetypes_BodyStr01"
S1_BENCH = S("1-06-bench", "リフォージングベンチ", _bench, lambda w: [
    P(anvil(330), 795, 230, L=0, o=0.2, fx="zoom", d=0.8),
    plq("リフォージングベンチ", 700, 470, 520, L=0, o=w(0, "リフォージング"), fx="pop", out_L=3, out_o=w(3, "フォージマスターズ", 0.5), style="text-align:center"),
    *[ic(_body, 110, 130 + i * 70, 250 + i * 40, L=2, o=w(2, "同じベース") + i * 0.25, fx="left", style="filter:grayscale(.6)") for i in range(3)],
    P('<div class=serif style="font-size:40px;font-weight:900;color:#e8dcc0">同じベース・未鑑定<br><span style="color:#ffd36b;font-size:60px">× 3</span></div>', 110, 450, 520,
      L=2, o=w(2, "未鑑定"), fx="up"),
    arrow(560, 280, L=2, o=w(2, "3 つ入れる")),
    arrow(1170, 280, L=2, o=w(2, "新しい装備", -0.3)),
    ic(_body, 200, 1320, 230, L=2, o=w(2, "新しい装備"), fx="zoom", pulse=True),
    P('<div class=serif style="font-size:40px;font-weight:900;color:#e8dcc0">新しい装備<br><span style="color:#ffd36b;font-size:60px">× 1</span></div>', 1550, 260, 340,
      L=2, o=w(2, "1 つ出てくる"), fx="right"),
    *[ic("waystone", 90, 160 + i * 60, 640, L=2, o=w(2, "ウェイストーン") + i * 0.15, fx="pop") for i in range(3)],
    *[ic("catalyst_attack", 90, 1300 + i * 60, 640, L=2, o=w(2, "触媒") + i * 0.15, fx="pop") for i in range(3)],
    P('<div class=serif style="font-size:46px;font-weight:900;color:#ffd36b">3 → 1</div>', 420, 660, L=2, o=w(2, "3 つで 1 つ"), fx="pop"),
    P('<div class=serif style="font-size:46px;font-weight:900;color:#ffd36b">3 → 1</div>', 1560, 660, L=2, o=w(2, "3 つで 1 つ", 0.3), fx="pop"),
    xmark(700, 455, 520, 120, L=3, o=w(3, "フォージマスターズ", -0.2)),
    plq("フォージマスターズベンチ", 640, 470, 640, L=3, o=w(3, "フォージマスターズ", 0.8), fx="zoom", pulse=True, se="plaque", style="text-align:center")])

_ref = [("m", "攻略サイトの事前情報だと、印を付けた装備をこの台でリフォージすると、印の MOD がランダムなフラクチャー MOD に変わる流れみたい。", "印の付いた行 → 金床 → 光ってフラクチャーに"),
        ("z", "素材で印を付けて、台で作り直すのだ！", "素材で印 → 台でリフォージ → フラクチャー MOD の流れの札")]
S1_REF = S("1-07-reforge", "印の MOD が<em>フラクチャー</em>に", _ref, lambda w: [
    P('<div class=serif style="font-size:38px;color:#a9c4ea;border:2px solid #4a6a9a;padding:6px 20px;background:rgba(25,40,70,.6)">攻略サイトの事前情報</div>',
      1380, 120, L=0, o=0.2, fx="fade"),
    card("装備 (レア)", [("MOD 1", "m"), dict(old=("要らない MOD" + MK.format(mark(50)), "r"), new=("フラクチャー MOD", "g"), L=0, o=w(0, "ランダムな"), lock=True),
                       ("MOD 3", "m")], 110, 290, 760, L=0, o=w(0, "印を付けた", -0.5), fx="left"),
    arrow(900, 300, L=0, o=w(0, "この台")),
    P(anvil(280), 1060, 260, L=0, o=w(0, "この台", 0.2), fx="zoom"),
    P('<div class=serif style="font-size:52px;font-weight:900;color:#ffb060;text-shadow:0 0 20px #f80">リフォージ</div>', 1360, 300, L=0, o=w(0, "リフォージ"), fx="right"),
    plq("素材で印", 110, 700, 380, L=1, o=0.2, fx="left"), arrow(510, 670, L=1, o=0.6),
    plq("台でリフォージ", 660, 700, 460, L=1, o=0.9, fx="left"), arrow(1140, 670, L=1, o=1.3),
    plq("フラクチャー MOD", 1290, 700, 500, L=1, o=1.6, fx="left", pulse=True)])

_rule = [("m", "印は素材を重ねて何個も付けられるけど、一度フラクチャーが付いた装備には、もう付けられないそうよ。", "印が 2 つ付く / フラクチャーの付いた装備に印 → ✕"),
         ("m", "さらに上の素材で、選んだサフィックスに印を付けて、決まった種類の MOD を付けるものもあるみたい。", "上の素材 3 つ、サフィックスに印 → 決まった種類"),
         ("z", "要らない MOD を、まとめて消えない MOD に変えられるかもしれないのだ！", "判子")]
S1_RULE = S("1-08-rules", "印のきまり (事前情報)", _rule, lambda w: [
    card("装備 (レア)", [("MOD 1" + MK.format(mark(46)), "m"), ("MOD 2" + MK.format(mark(46)), "m"), ("MOD 3", "m")], 110, 290, 680, L=0, o=0.2, fx="left"),
    P('<div class=serif style="font-size:44px;font-weight:900;color:#5fd068">何個も付けられる</div>', 150, 670, L=0, o=w(0, "何個も"), fx="up", out_L=2),
    card("フラクチャー済み", [("フラクチャー MOD", "g"), ("MOD 2", "m"), ("MOD 3", "m")], 1000, 290, 680, L=0, o=w(0, "一度"), fx="right"),
    P(mark(60), 1560, 470, L=0, o=w(0, "もう", -0.3), fx="down"),
    xmark(1500, 410, 180, 180, L=0, o=w(0, "付けられない")),
    P('<div class=serif style="font-size:44px;font-weight:900;color:#ff7a6a">もう付けられない</div>', 1040, 670, L=0, o=w(0, "付けられない", 0.3), fx="up", out_L=2),
    *[ic(k, 100, 110 + i * 110, 740, L=1, o=w(1, "上の素材") + i * 0.2, fx="spin", out_L=2)
      for i, k in enumerate(["conq_BloodvialofKomaki", "conq_BloodvialofEldra", "conq_BloodvialofRithva"])],
    P('<div class=serif style="font-size:44px;font-weight:900;color:#f0e2bd">上の素材: 選んだ<b style="color:#ffd36b">サフィックス</b>に印 → 決まった種類の MOD</div>',
      470, 760, 1400, L=1, o=w(1, "サフィックス"), fx="right", out_L=2),
    stamp("まとめて固定かも！", 560, 720, 60, L=2, o=0.4, fx="zoom", d=0.45)])

_weapon = [("m", "新しいのは素材だけじゃないわ。武器には、サフィックスの MOD が 18 個増えるの。", "武器、新しいサフィックス、「+18」"),
           ("z", "増えると、どうなるのだ？", "（間）"),
           ("m", "付く候補が増えるから、狙っている MOD は今より出にくくなるかもしれないわ。", "候補の帯が長くなり、狙いの割合が細くなる")]


def _bar(n: int, y: int, label: str, L: int, o: float) -> list[str]:
    seg = "".join(f'<div style="flex:1;border-right:2px solid #0b0807;background:{"#ffd36b" if i == 0 else "#4a3d22"}"></div>' for i in range(n))
    return [P(f'<div class=serif style="font-size:44px;font-weight:900;color:#f0e2bd">{label}</div>', 110, y + 10, L=L, o=o, fx="left"),
            P(f'<div style="display:flex;width:1500px;height:80px;border:3px solid #7a6535">{seg}</div>', 300, y, L=L, o=o + 0.2, fx="wipe", d=1.0)]


S1_WEAPON = S("1-09-weapon", "武器に、サフィックスが <em>18 個</em>増える", _weapon, lambda w: [
    ic(MACE, 280, 110, 300, L=0, o=w(0, "武器"), fx="left", out_L=2),
    card("武器 (レア)", [("サフィックスの候補", "w"), ("新しいサフィックス × 18", "g", 0, w(0, "18 個"))], 480, 300, 760,
         L=0, o=w(0, "武器", 0.2), fx="up", out_L=2),
    P('<div class=serif style="font-size:230px;font-weight:900;color:#ffd36b;text-shadow:0 0 40px #d9a441,0 5px 0 #000">+18</div>', 1330, 280,
      L=0, o=w(0, "18 個", 0.3), fx="zoom", pulse=True, out_L=2, se="plaque"),
    *_bar(8, 330, "前", 2, 0.2), *_bar(16, 480, "今", 2, w(2, "増える")),
    P('<div class=serif style="font-size:30px;color:#b08d45">金色 = 狙っている MOD (割合のイメージ)</div>', 300, 590, L=2, o=w(2, "狙っている"), fx="fade"),
    cap("候補が増える ＝ 狙いは出にくくなるかも", 300, 680, 1400, L=2, o=w(2, "出にくく"), fx="up")])

_belt = [("m", "ベルトにはプレフィックスの MOD が増えるわ。一番強い段で「フラスコは毎秒フラスコチャージ +0.56〜0.62」。", "ベルト、新しい行、フラスコと光る数字、段の札"),
         ("z", "待っているだけで、フラスコがたまっていくのだ。", "フラスコのゲージがたまる")]
S1_BELT = S("1-10-belt", "ベルトに、新しい<em>プレフィックス</em>", _belt, lambda w: [
    ic("Belts_Basetypes_Belt01", 300, 110, 300, L=0, o=0.2, fx="left"),
    card("ベルト (レア)", [("MOD 1", "m"), ("新しいプレフィックス (一番強い段)", "g", 0, w(0, "一番強い段"))], 480, 290, 1200,
         L=0, o=0.4, fx="up"),
    plq("段 (ティア) ＝ MOD の強さの段階", 1060, 195, 760, L=0, o=w(0, "一番強い段", 0.3), fx="right"),
    ic("Flasks_Basetypes_FlaskLife01", 200, 480, 610, L=0, o=w(0, "フラスコは"), fx="spin", pulse=True),
    P('<div class=serif style="font-size:56px;font-weight:900;color:#ffd36b;line-height:1.35;text-shadow:0 3px 0 #000">フラスコは毎秒<br>フラスコチャージ '
      '<span style="font-size:74px;color:#fff1b8">+0.56〜0.62</span></div>', 740, 610, 1100, L=0, o=w(0, "フラスコは", 0.3), fx="right", pulse=True, se="plaque"),
    P('<div style="width:600px;height:28px;border:3px solid #7a6535;background:linear-gradient(90deg,#c0392b,#ff7a6a)"></div>', 740, 800,
      L=1, o=0.2, fx="wipe", d=2.4)])

SLIDES = [S1_DOOR, S1_CASTLE, S1_FRAC, S1_MATS, S1_MARK, S1_BENCH, S1_REF, S1_RULE, S1_WEAPON, S1_BELT]

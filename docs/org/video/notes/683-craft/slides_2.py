"""2 章 フラックス (script-v2.md の 2 章、18 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。o は台詞の中の言葉の所 (w(...)) で決める。字幕と顔に隠れる y 880 より下・左下には置かない。
動きの正 = src/i18n/currency-hover-ja.json (冷却 = 火と雷の耐性 MOD を全部、同じ強さの冷気耐性へ。虚無 = 火・冷気・雷を全部混沌へ)。"""

from anim_kit import P, arrow, big, cap, card, door, ic, mystery, plq, xmark
from anim_lib import Slide, at_word
from slides_0 import stamp

CH = "② フラックス"
FLUX = ["flux_cold", "flux_fire", "flux_lightning", "flux_void"]  # poe2db の絵 (Expedition2/ArcaneFlux*)
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'
RES = {"火": "#ff5a3a", "冷": "#4aa3ff", "雷": "#ffd84a", "混": "#a05cff"}


def mk(lines: list[tuple[str, str, str]], sid: str):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid: str, head: str, lines: list[tuple[str, str, str]], build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def badge(k: str, size: int = 96) -> str:
    """耐性の丸い印 (火・冷・雷・混)。"""
    c = RES[k]
    return (f'<div class=serif style="width:{size}px;height:{size}px;border-radius:50%;display:flex;align-items:center;justify-content:center;'
            f'font-size:{int(size * .5)}px;font-weight:900;color:#fff;text-shadow:0 2px 0 #000;'
            f'background:radial-gradient(circle at 35% 30%,#fff6,{c} 45%,#000 125%);box-shadow:0 0 26px {c};border:3px solid #0008">{k}</div>')


def bar(k: str, name: str, pct: int, ok: bool) -> str:
    """耐性のバー (pct = 長さ %)。"""
    c = RES[k]
    tail = ('<span style="color:#5fd068">足りている ✓</span>' if ok else '<span style="color:#ff7a6a">足りない！</span>')
    return (f'<div style="display:flex;align-items:center;gap:26px;font-size:44px;font-weight:900">'
            f'<div class=serif style="width:220px;color:#f0e2bd">{name}</div>'
            f'<div style="width:760px;height:46px;border:3px solid #7a6535;background:#1a1410">'
            f'<div style="width:{pct}%;height:100%;background:linear-gradient(90deg,{c}aa,{c})"></div></div>{tail}</div>')


S2_DOOR = Slide("2-01-door", "", "", [("m", "2 つ目はフラックス。今回いちばん大きな変更よ。", "章の扉、フラックス 4 種が飛び込む")],
                door("②", "フラックス", "全部変わる → 1 つだけ変わる", FLUX))

_what = [("z", "フラックスって、どんなカレンシーなのだ？", "「？」"),
         ("m", "装備の耐性 MOD の属性を変えるカレンシーよ。冷却・火炎・雷撃・虚無の 4 種類があるわ。", "耐性 MOD の属性を変える → 4 種が順に出る")]
_names = [("冷却フラックス", "冷却"), ("火炎フラックス", "火炎"), ("雷撃フラックス", "雷撃"), ("虚無フラックス", "虚無")]
S2_WHAT = S("2-02-what", "フラックスとは", _what, lambda w: [
    P(mystery(200), 860, 330, L=0, o=0.2, fx="zoom", out_L=1),
    cap("装備の<b>耐性 MOD</b> の<br>属性を変えるカレンシー", 110, 250, 1700, L=1, o=w(1, "耐性", -0.2), fx="down", se="plaque"),
    *[ic(FLUX[i], 200, 150 + i * 430, 450, L=1, o=w(1, key, -0.2), fx="zoom", pulse=True) for i, (_, key) in enumerate(_names)],
    *[P(f'<div class=serif style="text-align:center;font-size:44px;font-weight:900;color:#ffd36b;text-shadow:0 3px 0 #000">{n}</div>',
        50 + i * 430, 680, 400, L=1, o=w(1, key, 0.1), fx="up") for i, (n, key) in enumerate(_names)]])

_res = [("z", "耐性って、火とか冷気とかのダメージを減らすやつなのだ？", "火・冷気の印"),
        ("m", "そう。耐性は火・冷気・雷・混沌の 4 つ。装備を作っていると、火の耐性は足りているのに冷気が足りない、なんてことがよくあるの。",
         "4 つの耐性の印 → 火は足りて冷気は足りないバー")]
_kinds = [("火", "火"), ("冷", "冷気"), ("雷", "雷"), ("混", "混沌")]
S2_RES = S("2-03-resist", "耐性は<em>4 つ</em>", _res, lambda w: [
    cap("耐性 ＝ その属性のダメージを減らす", 110, 250, 1700, L=0, o=w(0, "ダメージ", -0.3), fx="down"),
    *[P(badge(k, 120), 250 + i * 400, 380, L=1, o=w(1, word if i else "火・", -0.1), fx="zoom", out_L=1, out_o=w(1, "装備を作って"))
      for i, (k, word) in enumerate(_kinds)],
    *[P(f'<div class=serif style="text-align:center;font-size:46px;font-weight:900;color:#f0e2bd">{word}の耐性</div>', 160 + i * 400, 520, 300,
        L=1, o=w(1, word if i else "火・", 0.1), fx="up", out_L=1, out_o=w(1, "装備を作って")) for i, (_k, word) in enumerate(_kinds)],
    P(bar("火", "火の耐性", 100, True), 110, 420, L=1, o=w(1, "火の耐性"), fx="wipe", d=1.0),
    P(bar("冷", "冷気の耐性", 35, False), 110, 540, L=1, o=w(1, "冷気が足りない", -0.2), fx="wipe", d=1.0),
    stamp("よくある！", 1300, 690, 56, L=1, o=w(1, "よくある", -0.2), fx="zoom", d=0.45)])

_old = [("m", "そこでフラックス。たとえば冷却フラックスは、前は装備に付いている火と雷の耐性 MOD を全部、同じ強さの冷気耐性に変えていたの。",
         "前の札、冷却フラックスが飛ぶ → 火・雷の耐性が 2 行とも冷気耐性に"),
        ("z", "1 回で、耐性をまとめて冷気にそろえられたのだ！", "「1 回で まとめて」の判子")]
S2_OLD = S("2-04-old", "前の冷却フラックス", _old, lambda w: [
    card("装備 (レア)", [dict(old=("火耐性 +30%", "m"), new=("冷気耐性 +30%", "g"), L=0, o=w(0, "全部"), lock=False),
                       dict(old=("雷耐性 +25%", "m"), new=("冷気耐性 +25%", "g"), L=0, o=w(0, "全部", 0.4), lock=False),
                       ("ほかの MOD", "d")], 110, 300, 760, L=0, o=0.2, fx="left"),
    P(TG_OLD, 134, 270, L=0, o=0.5, fx="pop"),
    ic(FLUX[0], 220, 1000, 290, L=0, o=w(0, "冷却フラックス", -0.2), fx="spin", pulse=True),
    plq("冷却フラックス", 1260, 340, 520, L=0, o=w(0, "冷却フラックス", 0.3), fx="right"),
    big("火・雷の耐性を<br><b>全部 冷気</b>に", 1000, 520, 860, L=0, o=w(0, "同じ強さ", -0.3), fx="up", se="plaque"),
    cap("同じ強さのまま", 1000, 750, 700, L=0, o=w(0, "同じ強さ", 0.3), fx="fade"),
    stamp("1 回でまとめて！", 300, 700, 54, L=1, o=w(1, "まとめて", -0.3), fx="zoom", d=0.45)])

_tab = [("m", "火炎なら火に、雷撃なら雷に。虚無は火・冷気・雷を全部、混沌の耐性に変えていたわ。", "4 種のフラックスが何に変えたかの表 (前)")]
_rows = [(0, "冷却", ["火", "雷"], "冷", "冷気", None),
         (1, "火炎", ["冷", "雷"], "火", "火", "火炎"),
         (2, "雷撃", ["火", "冷"], "雷", "雷", "雷撃"),
         (3, "虚無", ["火", "冷", "雷"], "混", "混沌", "虚無")]


def _tab_parts(w) -> list[str]:
    out = [P(TG_OLD, 110, 250, L=0, o=0.2, fx="pop"),
           P('<div class=serif style="font-size:36px;color:#b08d45">フラックスが変えた物 (前)</div>', 240, 252, L=0, o=0.2, fx="fade")]
    for i, name, src, dst, dname, key in _rows:
        y = 320 + i * 140
        t = 0.1 if key is None else w(0, key, -0.2)
        out += [ic(FLUX[i], 120, 130, y - 6, L=0, o=t, fx="zoom"),
                P(f'<div class=serif style="font-size:46px;font-weight:900;color:#ffd36b">{name}</div>', 270, y + 28, L=0, o=t, fx="left"),
                *[P(badge(k, 90), 540 + j * 110, y + 8, L=0, o=t + 0.2 + j * 0.1, fx="pop") for j, k in enumerate(src)],
                arrow(900, y + 10, L=0, o=t + 0.5),
                P(badge(dst, 104), 1060, y, L=0, o=t + 0.7, fx="zoom", pulse=True),
                P(f'<div class=serif style="font-size:46px;font-weight:900;color:#f0e2bd">全部 {dname}耐性に</div>', 1200, y + 28,
                  L=0, o=t + 0.8, fx="right")]
    return out


S2_TAB = S("2-05-table", "4 種のフラックス (前)", _tab, _tab_parts)

_dbl = [("m", "ここがポイント。火と雷の耐性が両方とも冷気になるから、冷気耐性の MOD が 2 行並ぶ装備が作れたの。", "冷気耐性が 2 行並んで光る"),
        ("z", "普通は、同じ耐性は 1 行しか付かないのだ？", "「普通は 1 行だけ」の札"),
        ("m", "そう。だから 2 行並べられるのが、前のフラックスの強い使い方だったのよ。", "「前の強い使い方」の判子")]
S2_DBL = S("2-06-double", "冷気耐性が<em>2 行</em>並ぶ", _dbl, lambda w: [
    card("装備 (レア)", [dict(old=("火耐性 +30%", "m"), new=("冷気耐性 +30%", "g"), L=0, o=w(0, "両方とも"), lock=False),
                       dict(old=("雷耐性 +25%", "m"), new=("冷気耐性 +25%", "g"), L=0, o=w(0, "両方とも", 0.3), lock=False),
                       ("ほかの MOD", "d")], 110, 300, 760, L=0, o=0.1, fx="left"),
    P('<div style="width:732px;height:176px;border:5px solid #4aa3ff;box-shadow:0 0 34px #4aa3ff"></div>', 124, 394,
      L=0, o=w(0, "2 行並ぶ", -0.2), fx="pop", pulse=True),
    big("冷気耐性 <b>× 2 行</b>", 1000, 330, 860, L=0, o=w(0, "2 行並ぶ"), fx="right", se="plaque"),
    plq("普通は 同じ耐性は 1 行だけ", 1000, 500, 760, L=1, o=w(1, "1 行"), fx="up"),
    stamp("前の強い使い方", 1060, 680, 58, L=2, o=w(2, "強い使い方", -0.3), fx="zoom", d=0.45)])

_now = [("m", "それが 1.0.0 では、ランダムな MOD を 1 つだけ、その種類に変えるようになるの。", "今の札、1 行だけ冷気耐性に変わる"),
        ("z", "全部じゃなくて、1 つだけなのだ！？", "「1 つだけ」が弾む"),
        ("m", "しかも、同じ種類の MOD を何個も作ることはできない、と書かれているわ。", "「同じ種類は複数作れない」の札"),
        ("z", "じゃあ、冷気耐性を 2 行並べる作り方は、もうできないのだ…。", "前の 2 行に ✕"),
        ("m", "そうね。耐性をまとめてそろえる道具から、1 つずつ直す道具に変わる感じね。", "まとめてそろえる → 1 つずつ直す")]
S2_NOW = S("2-07-now", "フラックスは<em>1 つだけ</em>変える道具に", _now, lambda w: [
    card("装備 (レア)", [("冷気耐性 +30%", "g"), ("冷気耐性 +25%", "g"), ("ほかの MOD", "d")], 110, 290, 760, L=0, o=0.2, fx="left", old=True),
    P(TG_OLD, 134, 260, L=0, o=0.4, fx="pop"),
    card("装備 (レア)", [("火耐性 +30%", "m"), dict(old=("雷耐性 +25%", "m"), new=("冷気耐性 +25%", "g"), L=0, o=w(0, "1 つだけ", 0.2), lock=False),
                       ("ほかの MOD", "d")], 1000, 290, 760, L=0, o=w(0, "1.0.0", -0.2), fx="right"),
    P(TG_NEW, 1024, 260, L=0, o=w(0, "1.0.0"), fx="zoom"),
    P('<div class=big style="font-size:64px;color:#ffd36b;text-shadow:0 0 24px #f80">1 つだけ！</div>', 1500, 180, L=1, o=w(1, "1 つだけ", -0.2), fx="pop"),
    P('<div class=serif style="font-size:46px;font-weight:900;color:#ff7a6a;text-shadow:0 3px 0 #000"><span style="font-size:66px">✕</span> 同じ種類は何個も作れない</div>',
      1000, 690, 880, L=2, o=w(2, "同じ種類", -0.1), fx="zoom", pulse=True, se="plaque", out_L=4),
    xmark(160, 380, 660, 190, L=3, o=w(3, "2 行", 0.2)),
    plq("まとめてそろえる", 160, 720, 520, L=4, o=w(4, "まとめて", -0.2), fx="left"),
    arrow(720, 690, L=4, o=w(4, "1 つずつ", -0.4)),
    plq("1 つずつ直す", 870, 720, 440, L=4, o=w(4, "1 つずつ", -0.1), fx="left", pulse=True)])

_unk = [("z", "冷気耐性がもう付いている装備に冷却フラックスを使ったら、どうなるのだ？", "冷気耐性の付いた装備 + 冷却フラックス → ？"),
        ("m", "そこはまだ分からないの。実装されたら、色々試してみる予定よ。", "「まだ分からない」の札 → 「実装後に試す」の判子")]
S2_UNK = S("2-08-unknown", "冷気耐性がもう付いていたら？", _unk, lambda w: [
    card("装備 (レア)", [("冷気耐性 +30%", "g"), ("火耐性 +20%", "m"), ("ほかの MOD", "d")], 110, 290, 700, L=0, o=0.2, fx="left"),
    ic(FLUX[0], 200, 880, 330, L=0, o=w(0, "冷却フラックス", -0.2), fx="spin", pulse=True),
    arrow(1110, 380, L=0, o=w(0, "どうなる", -0.4)),
    P(mystery(220), 1300, 300, L=0, o=w(0, "どうなる", -0.1), fx="zoom"),
    plq("まだ分からない", 880, 600, 520, L=1, o=w(1, "まだ分からない", -0.3), fx="up"),
    stamp("実装されたら試す！", 1020, 730, 56, L=1, o=w(1, "色々試して", -0.2), fx="zoom", d=0.45)])

SLIDES = [S2_DOOR, S2_WHAT, S2_RES, S2_OLD, S2_TAB, S2_DBL, S2_NOW, S2_UNK]

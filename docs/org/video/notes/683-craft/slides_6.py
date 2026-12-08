"""6 章 小ネタ (script-v2.md の 6 章、17 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。
動きの正 = currency-hover-ja.json (アストリッドの創造性 = 空のオーグメントソケットに配置、一度ソケットすると取り外せない。
聖別のお告げ = 次にレアに使う神のオーブがそのアイテムを聖別する)。"""

from anim_kit import P, arrow, big, cap, card, door, ic, lock, plq, xmark
from anim_lib import Slide, at_word
from slides_0 import stamp

CH = "⑥ 小ネタ"
ASTRID = "rune__Astrid's Creativity"
SANCT, DIVINE = "OmenofSanctification", "divine"
ESS = "essence__perfect__Rings_PerfectEssence_IncreasedCastSpeed"
U_SKILL, U_SUP = "gem_uncut_skill", "gem_uncut_support"  # poe2db (Gems/UncutSkillGem・UncutSupportGem)
GEMS = ["SkillGemFireball_gem", "SkillGemSpark_gem", "SkillGemIceNova_gem"]
SUP = "SkillGemAddedFireDamageSupport_gem"
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def txt(t: str, x: int, y: int, size: int = 44, color: str = "#f0e2bd", **kw) -> str:
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};text-shadow:0 3px 0 #000">{t}</div>', x, y, **kw)


def coin(size: int = 110) -> str:
    """ゴールドの山 (自作)。"""
    c = "".join(f'<ellipse cx="{x}" cy="{y}" rx="34" ry="14" fill="url(#g)" stroke="#7a5a10" stroke-width="3"/>'
                for x, y in ((40, 80), (78, 80), (59, 62), (40, 44), (78, 44), (59, 26)))
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 118 110"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">'
            f'<stop offset="0" stop-color="#fff2a8"/><stop offset="1" stop-color="#c8961e"/></linearGradient></defs>{c}</svg>')


def hooded(size: int = 260) -> str:
    """フードの者 (自作の影)。"""
    return (f'<svg width="{size}" height="{size}" viewBox="0 0 200 200"><defs><radialGradient id="h" cx=".5" cy=".4" r=".6">'
            f'<stop offset="0" stop-color="#3a2f22"/><stop offset="1" stop-color="#120d08"/></radialGradient></defs>'
            f'<path d="M100 14 C55 14 38 60 40 100 L22 190 L178 190 L160 100 C162 60 145 14 100 14 Z" fill="url(#h)" stroke="#b08d45" stroke-width="4"/>'
            f'<ellipse cx="100" cy="96" rx="34" ry="40" fill="#050302"/>'
            f'<circle cx="88" cy="92" r="4" fill="#ffb060"/><circle cx="112" cy="92" r="4" fill="#ffb060"/></svg>')


S6_DOOR = Slide("6-01-door", "", "", [("m", "6 つ目は小ネタを 3 つ。", "章の扉")],
                door("⑥", "小ネタ", "3 つ、さっと", [ASTRID, SANCT, U_SKILL]))

_astrid = [("m", "まずはアストリッドの創造性のルーン。正直、今回の弱体化でいちばん痛いところよ。", "アストリッドの創造性、「いちばん痛い」"),
           ("z", "どんなルーンなのだ？", "「？」"),
           ("m", "装備のソケットに差すと、クラフトモッドをもう 1 つ付けられるようになるルーンよ。エッセンスや合金で付く MOD を、2 つにできるの。",
            "ソケットに差す → クラフト MOD が 2 行"),
           ("z", "強い MOD を 2 つ付けられるのは、すごいのだ！", "判子")]
S6_ASTRID = S("6-02-astrid", "アストリッドの創造性", _astrid, lambda w: [
    ic(ASTRID, 200, 110, 230, L=0, o=w(0, "アストリッド", -0.3), fx="spin", pulse=True),
    plq("アストリッドの創造性 (ルーン)", 340, 290, 700, L=0, o=w(0, "アストリッド", 0.3), fx="right"),
    stamp("いちばん痛い弱体化", 1100, 270, 54, L=0, o=w(0, "いちばん痛い", -0.3), fx="zoom", d=0.45, out_L=2),
    card("装備 (レア)", [("MOD 1", "m"),
                       ("クラフト MOD (エッセンス)", "g", 2, w(2, "エッセンス", -0.2)),
                       ("クラフト MOD (合金)", "g", 2, w(2, "合金", -0.2))], 110, 470, 900, L=2, o=w(2, "装備のソケット", -0.3), fx="up"),
    ic(ESS, 120, 1080, 480, L=2, o=w(2, "エッセンス", -0.3), fx="pop"),
    ic("alloy_celestial", 120, 1220, 480, L=2, o=w(2, "合金", -0.3), fx="pop"),
    big("クラフト MOD を <b>2 つ</b>に", 1060, 620, 800, L=2, o=w(2, "2 つにできる", -0.3), fx="up", se="plaque"),
    stamp("すごい！", 1500, 300, 60, L=3, o=w(3, "すごい", -0.3), fx="zoom", d=0.45)])

_sock = [("m", "今までは、一度差したら外せないけど、別のルーンで置き換えることはできたの。それが 1.0.0 では「ソケット固定」になるわ。ソケット固定は、一度差したら外すことも、置き換えることもできない、という意味よ。",
          "前: 外せない・置き換えできる → 今: ソケット固定 (外せない・置き換えもできない)"),
         ("m", "これを使ったエッセンスのクラフトの小ワザが色々あったんだけど、それが使えなくなってしまうのは悲しいわね。", "小ワザ → ✕"),
         ("z", "これは痛いのだ…。", "判子")]
S6_SOCK = S("6-03-socket", "<em>ソケット固定</em>に", _sock, lambda w: [
    P(TG_OLD, 110, 250, L=0, o=0.2, fx="pop"),
    txt("外す ✕　/　別のルーンで置き換える <span style='color:#5fd068'>◯</span>", 230, 244, 46, L=0, o=w(0, "置き換える", -0.4), fx="left"),
    P(TG_NEW, 110, 390, L=0, o=w(0, "1.0.0", -0.1), fx="zoom"),
    plq("ソケット固定", 200, 370, 420, L=0, o=w(0, "ソケット固定", -0.2), fx="left", se="plaque", pulse=True),
    P(lock(80), 640, 360, L=0, o=w(0, "ソケット固定", 0.2), fx="down"),
    txt("外す ✕　/　置き換える <span style='color:#ff7a6a'>✕</span>", 230, 500, 46, L=0, o=w(0, "置き換えることも", -0.2), fx="left"),
    ic(ASTRID, 160, 1400, 330, L=0, o=0.3, fx="zoom"),
    plq("エッセンスのクラフトの小ワザ", 200, 640, 760, L=1, o=w(1, "小ワザ", -0.3), fx="up"),
    P('<div style="width:780px;height:8px;background:#e0503a;box-shadow:0 0 14px #e0503a"></div>', 190, 672, L=1, o=w(1, "使えなく", -0.2), fx="wipe", se="miss"),
    stamp("痛い…", 1250, 640, 60, L=2, o=w(2, "痛い", -0.3), fx="zoom", d=0.45)])


def _scale(lo: float, hi: float, color: str, y: int) -> str:
    """70〜130% の目盛りの上に lo〜hi の帯。"""
    x0, k = 0, 1400 / 60  # 70% = 0
    return (f'<div style="position:relative;width:1400px;height:70px">'
            f'<div style="position:absolute;left:{(lo - 70) * k:.0f}px;width:{(hi - lo) * k:.0f}px;top:10px;height:50px;'
            f'background:linear-gradient(90deg,{color}88,{color});border:3px solid {color};box-shadow:0 0 20px {color}"></div></div>')


_sanct = [("m", "2 つ目は聖別。聖別のお告げを持って神のオーブを使うと、アイテムが聖別されて、MOD の値が変わるの。", "聖別のお告げ + 神のオーブ → 聖別、値が変わる"),
          ("m", "その変わる幅が、80〜120% になっていたバグが直って、本来の 78〜122% になるわ。", "幅の帯: 80〜120% → 78〜122%"),
          ("z", "上にも下にも、少し広がるのだ。", "帯の両端が光る")]
S6_SANCT = S("6-04-sanctify", "聖別の幅", _sanct, lambda w: [
    ic(SANCT, 170, 110, 230, L=0, o=w(0, "聖別のお告げ", -0.3), fx="spin"),
    txt("＋", 300, 280, 60, L=0, o=w(0, "神のオーブ", -0.4), fx="pop"),
    ic(DIVINE, 150, 370, 240, L=0, o=w(0, "神のオーブ", -0.2), fx="spin"),
    arrow(560, 270, L=0, o=w(0, "聖別されて", -0.4)),
    plq("聖別 ＝ MOD の値が変わる", 720, 290, 760, L=0, o=w(0, "聖別されて", -0.1), fx="right", se="plaque"),
    P(TG_OLD, 110, 500, L=1, o=w(1, "80", -0.4), fx="pop"),
    P(_scale(80, 120, "#9a8a6a", 0), 260, 480, L=1, o=w(1, "80", -0.3), fx="wipe", d=0.8),
    txt("80〜120% (バグ)", 260 + int(10 * 1400 / 60), 420, 40, "#b8a888", L=1, o=w(1, "バグ", -0.3), fx="fade"),
    P(TG_NEW, 110, 650, L=1, o=w(1, "本来", -0.3), fx="zoom"),
    P(_scale(78, 122, "#ffd36b", 0), 260, 630, L=1, o=w(1, "78", -0.3), fx="wipe", d=0.8, pulse=True),
    txt("78〜122% (本来)", 260 + int(8 * 1400 / 60), 720, 40, "#ffd36b", L=1, o=w(1, "78", 0.1), fx="fade"),
    stamp("上にも下にも 少し広がる", 1060, 720, 46, L=2, o=w(2, "広がる", -0.4), fx="zoom", d=0.45)])

_hood = [("m", "最後はフードの者。ゴールドと引き換えに、スキルジェムとサポートジェムを作り直してくれるようになるの。", "フードの者、ゴールド → ジェムを作り直す"),
         ("m", "同じ種類・レベルの未加工のジェムに戻してくれるわ。ただし、未加工のジェムから作れないジェムは作り直せないの。",
          "ジェム → 同じ種類・レベルの未加工のジェム、作れないジェムは ✕"),
         ("z", "間違えて作ったジェムも、やり直せるのだ！", "判子")]
S6_HOOD = S("6-05-hooded", "フードの者", _hood, lambda w: [
    P(hooded(240), 110, 230, L=0, o=w(0, "フードの者", -0.3), fx="zoom"),
    plq("フードの者", 380, 280, 340, L=0, o=w(0, "フードの者", 0.2), fx="right"),
    P(coin(110), 780, 260, L=0, o=w(0, "ゴールド", -0.2), fx="pop", se="treasure"),
    txt("ゴールドで", 900, 290, 44, "#ffd36b", L=0, o=w(0, "ゴールド", 0.1), fx="right"),
    ic(GEMS[0], 120, 1200, 250, L=0, o=w(0, "スキルジェム", -0.2), fx="pop"),
    ic(SUP, 120, 1330, 250, L=0, o=w(0, "サポートジェム", -0.2), fx="pop"),
    txt("を作り直す", 1460, 290, 44, L=0, o=w(0, "作り直して", -0.2), fx="right"),
    ic(GEMS[0], 130, 200, 520, L=1, o=w(1, "同じ種類", -0.4), fx="left"),
    arrow(380, 540, L=1, o=w(1, "同じ種類", -0.1)),
    ic(U_SKILL, 140, 540, 510, L=1, o=w(1, "未加工", -0.3), fx="zoom", pulse=True),
    txt("同じ種類・レベルの<br><span style='color:#ffd36b'>未加工のジェム</span>に戻す", 720, 520, 44, L=1, o=w(1, "未加工", -0.1), fx="right"),
    plq("未加工のジェムから作れないジェムは ✕", 200, 700, 1000, L=1, o=w(1, "ただし", -0.1), fx="up"),
    stamp("やり直せる！", 1350, 670, 58, L=2, o=w(2, "やり直せる", -0.3), fx="zoom", d=0.45)])

_story = [("m", "そう。ストーリーの途中でも、ゴールドさえあれば別のスキルに作り直せるの。", "ストーリーの途中、ゴールド → 別のスキル"),
          ("m", "スキルを変えたり、気になるスキルを試したりするのが、ぐっと気軽になるわね。", "スキルが入れ替わる"),
          ("z", "いろんなスキルを試してみたくなるのだ！", "判子")]
S6_STORY = S("6-06-story", "スキル選びが<em>気軽に</em>", _story, lambda w: [
    plq("ストーリーの途中でも", 110, 260, 600, L=0, o=w(0, "ストーリー", -0.3), fx="left"),
    P(coin(120), 780, 240, L=0, o=w(0, "ゴールド", -0.3), fx="pop"),
    arrow(940, 270, L=0, o=w(0, "別のスキル", -0.4)),
    ic(GEMS[1], 140, 1100, 240, L=0, o=w(0, "別のスキル", -0.1), fx="spin", pulse=True),
    *[ic(g, 150, 300 + i * 420, 480, L=1, o=w(1, "スキルを変え", -0.3) + i * 0.35, fx="zoom") for i, g in enumerate(GEMS)],
    *[arrow(480 + i * 420, 520, L=1, o=w(1, "スキルを変え", 0.0) + i * 0.35) for i in range(2)],
    big("<b>ぐっと気軽</b>に", 1100, 680, 700, L=1, o=w(1, "ぐっと", -0.2), fx="up", se="plaque"),
    stamp("試したくなる！", 300, 690, 56, L=2, o=w(2, "試して", -0.3), fx="zoom", d=0.45)])

SLIDES = [S6_DOOR, S6_ASTRID, S6_SOCK, S6_SANCT, S6_HOOD, S6_STORY]

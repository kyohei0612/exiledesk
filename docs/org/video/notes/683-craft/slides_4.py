"""4 章 合金 (script-v2.md の 4 章、15 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。
動きの正 = currency-hover-ja.json (合金 = ランダムなモッドを 1 個取り除き、レアに確定で新しいモッドを追加。
左側 / 右側の結晶化のお告げ = 次のパーフェクト・コラプトエッセンスがプレフィックス / サフィックスだけを取り除く)。"""

from anim_kit import P, arrow, big, cap, card, door, ic, mystery, plq, xmark
from anim_lib import Slide, at_word
from slides_0 import stamp

CH = "④ 合金"
CEL, SWF = "alloy_celestial", "alloy_swift"  # poe2db (Expedition2/Alloy4・PureVerisium)
OM_L, OM_R = "OmenofSinistralCrystallisation", "OmenofDextralCrystallisation"
MACE = "Weapons_OneHandWeapons_OneHandMaces_Basetypes_1HMace01"
TG_OLD = '<span style="position:static" class="tag">前</span>'
TG_NEW = '<span style="position:static" class="tag now">今</span>'


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def txt(t: str, x: int, y: int, size: int = 44, color: str = "#f0e2bd", **kw) -> str:
    return P(f'<div class=serif style="font-size:{size}px;font-weight:900;color:{color};text-shadow:0 3px 0 #000">{t}</div>', x, y, **kw)


S4_DOOR = Slide("4-01-door", "", "", [("m", "4 つ目は合金。", "章の扉")],
                door("④", "合金", "付く MOD が 2 つ変わる", [CEL, SWF, OM_L]))

_what = [("z", "合金って、どんなカレンシーなのだ？", "「？」"),
         ("m", "レアの装備から MOD をランダムに 1 つ取り除いて、代わりに決まった MOD を 1 つ確実に付けるカレンシーよ。何が付くかは、合金の種類と装備の部位で決まっているの。",
          "1 行が崩れる → 決まった MOD が付く → 「合金の種類 × 部位」"),
         ("z", "何が付くか分かっているのは、安心なのだ。", "「安心」の判子")]
S4_WHAT = S("4-02-what", "合金とは", _what, lambda w: [
    P(mystery(180), 1500, 260, L=0, o=0.2, fx="zoom", out_L=1),
    card("装備 (レア)", [("MOD 1", "m"), dict(old=("MOD 2", "m"), new=("決まった MOD", "g"), L=1, o=w(1, "取り除いて", -0.3), lock=False, fr=True),
                       ("MOD 3", "m")], 110, 290, 760, L=1, o=0.1, fx="left"),
    ic(CEL, 170, 960, 300, L=1, o=w(1, "ランダムに", -0.4), fx="spin"),
    ic(SWF, 170, 1140, 300, L=1, o=w(1, "ランダムに", -0.1), fx="spin"),
    big("1 つ取り除いて<br><b>決まった MOD を確実に</b>", 1000, 500, 860, L=1, o=w(1, "確実に", -0.3), fx="up", se="plaque"),
    plq("合金の種類 × 装備の部位", 110, 680, 700, L=1, o=w(1, "合金の種類", -0.2), fx="left"),
    stamp("安心！", 1300, 720, 60, L=2, o=w(2, "安心", -0.3), fx="zoom", d=0.45)])

_cel = [("m", "1 つ目は天体の合金。スタッフやワンドには最大マナとスペルスキルのレベル、マーシャル武器には命中力とアタックスピードが付いていたの。",
         "天体の合金、スタッフ・ワンド → 最大マナ・スペルスキルのレベル、マーシャル武器 → 命中力・アタックスピード"),
        ("m", "1.0.0 では、マーシャル武器に付くのが、アタックスピード 5〜8% 増加から、クリティカルヒット率 5〜8% 増加に変わるわ。",
         "アタックスピードの行が崩れてクリティカルヒット率に"),
        ("z", "速さから、クリティカルに変わるのだ！", "「速さ → クリティカル」")]
S4_CEL = S("4-03-celestial", "天体の合金", _cel, lambda w: [
    ic(CEL, 190, 110, 240, L=0, o=w(0, "天体の合金", -0.3), fx="spin", pulse=True),
    plq("天体の合金", 320, 270, 380, L=0, o=w(0, "天体の合金", 0.2), fx="right"),
    ic("Weapons_TwoHandWeapons_Staves_Basetypes_Staff01", 120, 830, 240, L=0, o=w(0, "スタッフ", -0.2), fx="pop"),
    ic("Weapons_OneHandWeapons_Wands_Basetypes_Wand01", 120, 950, 240, L=0, o=w(0, "ワンド", -0.2), fx="pop"),
    txt("最大マナ ・ スペルスキルのレベル", 1100, 270, L=0, o=w(0, "最大マナ", -0.1), fx="right"),
    ic(MACE, 120, 830, 400, L=0, o=w(0, "マーシャル武器", -0.2), fx="pop", out_L=1),
    ic("Weapons_TwoHandWeapons_Bows_Basetypes_Bow01", 120, 950, 400, L=0, o=w(0, "マーシャル武器", 0.1), fx="pop", out_L=1),
    txt("命中力 ・ アタックスピード", 1100, 430, L=0, o=w(0, "命中力", -0.1), fx="right", out_L=1),
    card("マーシャル武器 (レア)", [("命中力", "w"),
                             dict(old=("アタックスピード 5〜8% 増加", "w"), new=("クリティカルヒット率 5〜8% 増加", "g"), L=1, o=w(1, "クリティカル", -0.3),
                                  lock=False, fr=True)], 600, 400, 1000, L=1, o=w(1, "マーシャル武器", -0.3), fx="up"),
    P(TG_NEW, 624, 370, L=1, o=w(1, "1.0.0"), fx="zoom"),
    stamp("速さ → クリティカル", 900, 720, 54, L=2, o=w(2, "クリティカル", -0.4), fx="zoom", d=0.45)])

_swf = [("m", "2 つ目は迅速の合金。手袋にはキャストスピード、指輪にはアタックスピード、盾やフォーカスにはトーテムの設置スピード、ベルトには「フラスコは毎秒 0.75〜1 チャージ」が付いていたの。",
         "迅速の合金、部位ごとに付く物の表 (手袋・指輪・盾とフォーカス・ベルト)"),
        ("m", "このうち、ベルトのフラスコチャージが付かなくなるわ。", "ベルトの行に ✕")]
_swf_rows = [(["Armours_Gloves_Basetypes_GlovesStr01"], "手袋", "キャストスピード", "手袋"),
             (["Rings_Basetypes_GoldRing"], "指輪", "アタックスピード", "指輪"),
             (["Offhand_Shields_Buckler01", "Offhand_Foci_Basetypes_Focus01"], "盾・フォーカス", "トーテムの設置スピード", "盾や"),
             (["Belts_Basetypes_Belt01"], "ベルト", "フラスコは毎秒 0.75〜1 チャージ", "ベルトには")]


def _swf_parts(w) -> list[str]:
    out = [ic(SWF, 170, 1620, 230, L=0, o=w(0, "迅速の合金", -0.3), fx="spin", pulse=True),
           plq("迅速の合金", 1560, 410, 300, L=0, o=w(0, "迅速の合金", 0.2), fx="down", style="text-align:center")]
    for i, (ics, part, mod, key) in enumerate(_swf_rows):
        y, t = 250 + i * 150, w(0, key, -0.3)
        out += [*[ic(k, 110, 110 + j * 110, y, L=0, o=t + j * 0.15, fx="pop") for j, k in enumerate(ics)],
                txt(part, 350, y + 30, 42, "#ffd36b", L=0, o=t + 0.1, fx="left"),
                arrow(700, y, L=0, o=t + 0.3),
                txt(mod, 850, y + 30, 42, L=0, o=t + 0.4, fx="right")]
    out += [P('<div style="width:1440px;height:8px;background:#e0503a;box-shadow:0 0 14px #e0503a"></div>', 100, 752, L=1, o=w(1, "付かなくなる", -0.4), fx="wipe", se="miss"),
            txt("付かなくなる", 1560, 690, 46, "#ff7a6a", L=1, o=w(1, "付かなくなる", -0.1), fx="zoom")]
    return out


S4_SWF = S("4-04-swift", "迅速の合金", _swf, _swf_parts)

_belt = [("z", "ベルトでフラスコチャージが欲しい時は、どうするのだ？", "「？」"),
         ("m", "1 章で話した、ベルトの新しいプレフィックスがあるわ。合金で付けるものから、普通の MOD で狙うものに移った感じね。",
          "1 章のベルトの行 → 「合金で付ける → 普通の MOD で狙う」"),
         ("m", "ベルトに迅速の合金を使ったら何が付くのかはまだ分からないから、実装されたら色々試してみる予定よ。", "ベルト + 迅速の合金 → ？、判子")]
S4_BELT = S("4-05-belt", "ベルトのフラスコチャージは？", _belt, lambda w: [
    ic("Belts_Basetypes_Belt01", 220, 110, 250, L=0, o=0.1, fx="left"),
    P(mystery(150), 400, 280, L=0, o=w(0, "どうする", -0.2), fx="zoom", out_L=1),
    card("ベルト (レア)", [("新しいプレフィックス", "g"), ("フラスコは毎秒 フラスコチャージ", "w")], 400, 250, 900, L=1, o=w(1, "ベルトの新しい", -0.4), fx="up",
         out_L=2),
    plq("合金で付ける", 110, 560, 440, L=1, o=w(1, "合金で付ける", -0.2), fx="left", out_L=2),
    arrow(580, 530, L=1, o=w(1, "普通の", -0.4), out_L=2),
    plq("普通の MOD で狙う", 730, 560, 560, L=1, o=w(1, "普通の", -0.1), fx="left", pulse=True, out_L=2),
    ic(SWF, 170, 700, 300, L=2, o=w(2, "迅速の合金", -0.3), fx="spin"),
    arrow(920, 340, L=2, o=w(2, "何が付く", -0.4)),
    P(mystery(200), 1080, 290, L=2, o=w(2, "何が付く"), fx="zoom"),
    stamp("実装されたら試す！", 900, 620, 56, L=2, o=w(2, "色々試して", -0.2), fx="zoom", d=0.45)])

_omen = [("m", "最後に、左側と右側の結晶化のお告げ。左はプレフィックスだけ、右はサフィックスだけを取り除くお告げよ。", "左右のお告げ、プレフィックス / サフィックスだけ"),
         ("m", "これに「合金にも効く」と書かれたわ。説明が足されただけで、動きは変わらないの。", "「合金にも効く」の札、「動きは同じ」"),
         ("z", "合金で、消す側を選べるのだ！", "「消す側を選べる」の判子")]
S4_OMEN = S("4-06-omen", "結晶化のお告げ", _omen, lambda w: [
    ic(OM_L, 190, 200, 240, L=0, o=w(0, "左側", -0.2), fx="spin"),
    txt("左側の結晶化のお告げ", 110, 450, 42, "#ffd36b", L=0, o=w(0, "左側", 0.2), fx="up"),
    txt("プレフィックスだけ 取り除く", 110, 520, 40, L=0, o=w(0, "左は", -0.1), fx="up"),
    ic(OM_R, 190, 1100, 240, L=0, o=w(0, "右側", -0.2), fx="spin"),
    txt("右側の結晶化のお告げ", 1010, 450, 42, "#ffd36b", L=0, o=w(0, "右側", 0.2), fx="up"),
    txt("サフィックスだけ 取り除く", 1010, 520, 40, L=0, o=w(0, "右は", -0.1), fx="up"),
    plq("＋ 合金にも効く", 110, 640, 520, L=1, o=w(1, "合金にも", -0.2), fx="left", se="plaque", pulse=True),
    cap("説明が足されただけ (動きは同じ)", 700, 650, 1100, L=1, o=w(1, "説明", -0.1), fx="right"),
    ic(CEL, 120, 1560, 230, L=1, o=w(1, "合金にも", 0.2), fx="pop"),
    stamp("消す側を選べる！", 1100, 760, 50, L=2, o=w(2, "選べる", -0.3), fx="zoom", d=0.45)])

SLIDES = [S4_DOOR, S4_WHAT, S4_CEL, S4_SWF, S4_BELT, S4_OMEN]

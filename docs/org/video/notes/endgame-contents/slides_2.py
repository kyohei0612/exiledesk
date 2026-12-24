"""章 2 マップの小さい仕組み (script-ch2.md、9 行、12-24 エンドゲームのコンテンツ全部ざっと)。言う事 = マップの中で出会う小さい仕組みは、寄り道すると良い物が出る。
扉 → 四つだけ → エッセンス (結晶のモンスター・マジックをレアに) → ストロングボックス (宝箱の絵) → ローグエグザイル (影絵) → アズメリの精霊 (光の玉) → ほかにも。
エッセンスはアイコン、箱は anim_kit の宝箱 (自作)、ローグエグザイルは絵が無いので影絵の札、精霊は光の玉 (自作の丸)。"""

from anim_kit import chest, ic
from kit import BLUE, GOLD, GREEN, PINK, RED, P, arrow, big, box, chdoor, chip, scene, slides_of, who_box

S = slides_of("2")
PURP, WISP = "#9a6ad0", "#9ff0ff"
ESS = ["essence__lesser__Amulets_Essence_IncreasedLife", "essence__normal__Amulets_Essence_IncreasedLife",
       "essence__greater__Amulets_Essence_IncreasedLife"]


def orb(size: int = 220) -> str:
    """アズメリの精霊 = 逃げ回る光の玉 (自作の丸。アイコンがリポに無いので)。"""
    return (f'<div style="width:{size}px;height:{size}px;border-radius:50%;background:radial-gradient(circle at 40% 35%,#fff,{WISP} 30%,#2a8fb066 70%,transparent 72%);'
            f'box-shadow:0 0 60px {WISP},0 0 120px #2a8fb0"></div>')


S2_DOOR = S("2-00-door", "", 1, 1, lambda w: chdoor("2", "マップの小さい仕組み", "見かけたら、寄り道", GREEN))

S2_FOUR = S("2-01-four", "", 2, 2, lambda w: [
    scene("crumblingcity", dim=0.72),
    big("小さい仕組みを、四つだけ紹介", 160, 300, 1600, size=80, L=0, o=0.3, se="plaque"),
    *[chip(n, 460 + i * 280, 560, c, size=56, L=0, o=0.6 + i * 0.15) for i, (n, c) in enumerate([("1", GOLD), ("2", BLUE), ("3", RED), ("4", WISP)])]])

S2_ESS = S("2-02-essence", "エッセンス", 3, 4, lambda w: [
    scene("crumblingcity", dim=0.74),
    *[ic(k, 150, 160 + i * 170, 230, L=0, o=1.0 + i * 0.15) for i, k in enumerate(ESS)],
    chip("結晶に閉じ込められた強いモンスター", 720, 240, PURP, fg="#fff", size=40, L=0, o=w(0, "結晶に", -0.3)),
    chip("放して倒すと、エッセンスが手に入る", 720, 360, GREEN, size=40, L=0, o=w(0, "放して", -0.3)),
    chip("マジックの装備", 160, 560, BLUE, fg="#fff", size=44, L=1, o=w(1, "マジック", -0.3)),
    arrow(560, 540, L=1, o=w(1, "決まった", -0.5)),
    box("決まったモッドを一つ持つレア", 720, 530, 1000, color=GOLD, size=46, sub="カレンシー", L=1, o=w(1, "決まった", -0.3), se="plaque")])

S2_BOX = S("2-03-strongbox", "ストロングボックス", 5, 5, lambda w: [
    scene("crumblingcity", dim=0.76),
    P(chest(300), 160, 260, L=0, o=1.0),
    chip("鍵のかかった箱", 620, 240, GOLD, size=44, L=0, o=w(0, "鍵の", -0.3)),
    chip("開けると敵の群れが出てくる", 620, 370, RED, fg="#fff", size=44, L=0, o=w(0, "開けると", -0.3)),
    chip("倒すと中身がもらえる", 620, 500, GREEN, size=44, L=0, o=w(0, "倒すと", -0.3))])

S2_ROGUE = S("2-04-rogue", "ローグエグザイル", 6, 6, lambda w: [
    scene("townfire", dim=0.76),
    who_box("ローグエグザイル", "強い敵", 160, 220, w=420, h=360, color=RED, L=0, o=1.0, se="plaque"),
    chip("プレイヤーと同じように戦う", 680, 260, PURP, fg="#fff", size=44, L=0, o=w(0, "プレイヤー", -0.3)),
    chip("倒すと装備を一式落とす", 680, 400, GOLD, size=44, L=0, o=w(0, "倒すと", -0.3))])

S2_WISP = S("2-05-wisp", "アズメリの精霊", 7, 7, lambda w: [
    scene("crumblingcity", dim=0.78),
    P(orb(220), 200, 260, L=0, o=1.0),
    chip("逃げ回る光の玉", 160, 560, WISP, size=42, L=0, o=w(0, "逃げ回る", -0.3)),
    chip("レアやユニークの敵に取り憑く", 680, 240, PURP, fg="#fff", size=42, L=0, o=w(0, "レアや", -0.3)),
    chip("憑かれた敵は強くなる", 680, 370, RED, fg="#fff", size=42, L=0, o=w(0, "憑かれた", -0.3)),
    chip("報酬も良くなる", 680, 500, GREEN, size=42, L=0, o=w(0, "報酬も", -0.3))])

S2_MORE = S("2-06-more", "ほかにも", 8, 9, lambda w: [
    scene("crumblingcity", dim=0.76),
    chip("見かけたら、寄り道するのがいい", 160, 240, PINK, size=44, L=0, o=0.3),
    box("ボスを呼ぶ石の輪", 160, 420, 760, color=RED, size=48, L=1, o=w(1, "ボスを呼ぶ", -0.3)),
    box("自分の隠れ家にできるマップ", 980, 420, 780, color=BLUE, size=48, L=1, o=w(1, "自分の", -0.3))])

SLIDES = [S2_DOOR, S2_FOUR, S2_ESS, S2_BOX, S2_ROGUE, S2_WISP, S2_MORE]

# 札を読み切れる秒は、無音の止めでなく札を早く出して取る (fit.py)。章の扉の止めは 0.3 秒 (オーナー 12-23 に扉の 1 秒の無音を嫌った)。
from fit import fit  # noqa: E402

fit(SLIDES, {"2-00-door": 0.2})  # 扉の後の無音が 0.6 秒に届いたので縮める

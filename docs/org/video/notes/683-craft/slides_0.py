"""0 章 つかみ (script-v2.md の 0 章、13 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。行の長さは声 (voice.json) から決まる。"""

from anim_kit import P, big, cap, chest, ic, lock, mystery, plq
from anim_lib import Slide


def sheet(x: int, y: int, rot: float, *, title: bool = False, **kw) -> str:
    """パッチノートの紙 1 枚 (傾きは中の箱に持たせる。外は飛び込みの動きに使う)。"""
    head = ('<div class=serif style="font-size:30px;font-weight:900;color:#4a3418;padding:18px 26px 6px">'
            'パッチノート 1.0.0</div>') if title else '<div style="height:30px"></div>'
    lines = "".join(f'<div style="height:12px;margin:14px 26px 0;width:{w}%;background:#8a7656;opacity:.55;border-radius:3px"></div>'
                    for w in (82, 90, 70, 86, 60, 88, 76))
    inner = (f'<div style="width:400px;height:300px;transform:rotate({rot}deg);background:linear-gradient(#efe2bf,#d4c095);'
             f'border:2px solid #8a7340;box-shadow:0 10px 30px rgba(0,0,0,.8)">{head}{lines}</div>')
    return P(inner, x, y, **kw)


def flux_orb(color: str, size: int = 110) -> str:
    """フラックスの玉 (アイコンがリポに無いので自作。前の絵の orb と同じ描き方)。"""
    return (f'<div style="width:{size}px;height:{size}px;border-radius:50%;'
            f'background:radial-gradient(circle at 35% 30%,#fff8,{color} 40%,#000 120%);box-shadow:0 0 34px {color}"></div>')


def stamp(text: str, x: int, y: int, size: int = 46, **kw) -> str:
    """赤い判子の札 (判子の音)。"""
    kw.setdefault("se", "stamp")
    return P(f'<div class=serif style="display:inline-block;transform:rotate(-8deg);border:6px solid #e0503a;color:#ff6a4a;'
             f'font-size:{size}px;font-weight:900;padding:6px 22px;background:rgba(40,8,4,.75);box-shadow:0 0 30px rgba(224,80,58,.6)">'
             f'{text}</div>', x, y, **kw)


def label(name: str, sub: str, x: int, y: int, w: int = 520, **kw) -> str:
    return P(f'<div style="text-align:center"><div class=serif style="font-size:54px;font-weight:900;color:#ffd36b;'
             f'text-shadow:0 3px 0 #000">{name}</div><div style="font-size:34px;font-weight:700;color:#e8dcc0;margin-top:6px">{sub}</div></div>',
             x, y, w, **kw)


# --- 1 枚目: 題 → パッチノートの紙の山 → クラフトだけ抜き出す --------------------------------------
_pile = [(760, 525, -6), (780, 505, 4), (740, 485, -2), (770, 465, 7), (750, 445, -8), (775, 425, 3)]
_pile2 = [(760, 405, -4), (745, 385, 6), (770, 365, -7), (755, 345, 2), (750, 330, 5)]
_rain = ["chaos", "exalt", "divine", "annul", "regal", "transmute", "alchemy", "OmenofSinistralExaltation"]

S0_TITLE = Slide(
    "0-01-title", "", "",
    [("z", "PoE2 の 1.0.0 のパッチノートが出たのだ！ さっそく読もうとしたけど、すごい量で読み切れないのだ…。", "題字 → 紙が 1 枚ずつ落ちて山になる"),
     ("m", "本当に膨大よね。クラフト以外にも、いろんな所が変わっているわ。", "紙の山がさらに高く積もる、「膨大」の字"),
     ("m", "だから今回は、その中からクラフトで気になった所をピックアップして紹介するわ。", "山から 1 枚が抜き出され、「クラフト」の判子"),
     ("z", "クラフトだけでも、けっこうありそうなのだ。", "カレンシーのアイコンが次々に飛び込む")],
    [P('<div class=serif style="text-align:center;font-size:52px;color:#b08d45;letter-spacing:8px">PoE2 1.0.0 パッチノート</div>',
       0, 70, 1920, L=0, fx="down"),
     P('<div class=serif style="text-align:center;font-size:150px;font-weight:900;color:#f0e2bd;text-shadow:0 5px 0 #000,0 0 50px rgba(217,164,65,.6)">クラフト編</div>',
       0, 130, 1920, L=0, o=0.4, fx="zoom", d=0.9, se="title"),
     *[sheet(x, y, r, title=i == len(_pile) - 1, L=0, o=2.0 + i * 0.3, fx="down", d=0.5) for i, (x, y, r) in enumerate(_pile)],
     *[sheet(x, y, r, title=i == len(_pile2) - 1, L=1, o=0.1 + i * 0.25, fx="down", d=0.5) for i, (x, y, r) in enumerate(_pile2)],
     big("とにかく<br><b>膨大</b>！", 1300, 430, 520, L=1, o=1.6, fx="right", out_L=2, se="plaque"),
     P('<div class=serif style="font-size:40px;color:#b08d45">クラフト以外も<br>いろいろ変わった</div>', 1300, 680, 520, L=1, o=2.4, fx="up", out_L=2),
     sheet(170, 420, -5, title=True, L=2, o=0.6, fx="left"),
     stamp("クラフト", 300, 560, 64, L=2, o=1.4, fx="zoom", d=0.45),
     cap("気になった所を<br>ピックアップ", 1260, 470, 600, L=2, o=2.4, fx="right", se="plaque"),
     *[ic(k, 110, (130 + i * 150) if i < 4 else (1260 + (i - 4) * 150), 725, L=3, o=0.1 + i * 0.18, fx="spin") for i, k in enumerate(_rain)]],
    tail=0.6, still_line=(3, 2.4),
)

# --- 2 枚目: 特に気になった 3 つ (フラックス・フラクチャー・宝物庫) → ほかに合金・ジュエル ------------
_cols = [110, 700, 1290]
_frame = ('<div style="width:520px;height:470px;border:4px solid #7a6535;background:linear-gradient(#1a1410e6,#0d0a08e6);'
          'box-shadow:0 0 0 3px #0b0807,0 0 0 5px #4a3d22,0 0 60px rgba(0,0,0,.9)"></div>')
_num = '<div class=serif style="font-size:64px;font-weight:900;color:#c9a95a;text-shadow:0 0 20px rgba(217,164,65,.6)">{}</div>'
_check = '<div style="font-size:90px;font-weight:900;color:#5fd068;text-shadow:0 0 24px rgba(95,208,104,.7),0 4px 0 #000">✓</div>'
_flux = [("#4aa3ff", 0, 0), ("#ff5a3a", 1, 0), ("#ffd84a", 0, 1), ("#a05cff", 1, 1)]

S0_TOP3 = Slide(
    "0-02-top3", "今日の動画", "特に気になったのは <em>3 つ</em>",
    [("m", "細かい所まで入れるとね。でも、特に気になったのは 3 つよ。", "3 つの枠と「？」が並ぶ"),
     ("m", "1 つ目はフラックス。耐性の MOD を変えるカレンシーなんだけど、動きがガラッと変わるわ。", "4 色のフラックスが大きく飛び込む、「ガラッと変わる」の判子"),
     ("z", "いつも使っていたやつなのだ…！", "「いつもの！」の札"),
     ("m", "2 つ目はフラクチャー。MOD を固定する決まりが、いくつも変わるの。", "フラクチャーオーブが大きく飛び込み、錠が落ちる"),
     ("m", "3 つ目は新しいクラフト素材。城を征服すると見つかる宝物庫で、要らない MOD を作り直せる素材が手に入るわ。", "宝箱が大きく飛び込む、「NEW」の判子"),
     ("z", "どれも、いつものクラフトに関わりそうなのだ。", "3 つの枠に ✓"),
     ("m", "ほかにも、合金やジュエルのエモーションなんかも変わっているわ。", "下に合金・ジュエル・エモーションが小さく並ぶ")],
    [*[P(_frame, x, 230, L=0, o=0.2 + i * 0.25, fx="pop") for i, x in enumerate(_cols)],
     *[P(_num.format(n), x + 24, 240, L=0, o=0.4 + i * 0.25, fx="fade") for i, (x, n) in enumerate(zip(_cols, "①②③"))],
     *[P(mystery(150), x + 155, 330, L=0, o=0.6 + i * 0.25, fx="zoom", out_L=ol) for i, (x, ol) in enumerate(zip(_cols, (1, 3, 4)))],
     # ① フラックス
     *[P(flux_orb(c, 96), 150 + i * 115, 330, L=1, o=0.3 + i * 0.3, fx="zoom") for i, (c, _dx, _dy) in enumerate(_flux)],
     label("フラックス", "耐性の MOD を変える", 110, 555, L=1, o=1.6, fx="up"),
     stamp("ガラッと変わる", 300, 200, 38, L=1, o=3.4, fx="zoom", d=0.45),
     P('<div class=plq style="font-size:38px;color:#ffd36b">いつもの！</div>', 250, 440, L=2, o=0.1, fx="pop", pulse=True),
     # ② フラクチャー
     ic("fracture", 220, 850, 295, L=3, o=0.3, fx="zoom", d=0.8),
     P(lock(90), 1060, 405, L=3, o=1.1, fx="down"),
     label("フラクチャー", "MOD を固定する決まり", 700, 555, L=3, o=1.5, fx="up"),
     # ③ 新しいクラフト素材 (宝物庫)
     P(chest(250), 1425, 310, L=4, o=0.3, fx="zoom", d=0.8),
     label("新しい素材", "城の宝物庫で見つかる", 1290, 555, L=4, o=1.4, fx="up"),
     stamp("NEW", 1640, 210, 46, L=4, o=2.4, fx="zoom", d=0.45),
     # どれも ✓
     *[P(_check, x + 92, 222, L=5, o=0.2 + i * 0.3, fx="pop") for i, x in enumerate(_cols)],
     # ほかにも (小さく)
     P('<div class=serif style="font-size:40px;font-weight:900;color:#b08d45">ほかにも</div>', 380, 745, L=6, o=0.0, fx="left"),
     P(flux_orb("#e8c66a", 80), 640, 730, L=6, o=0.5, fx="pop"),
     P('<div class=serif style="font-size:42px;font-weight:900;color:#f0e2bd">合金</div>', 740, 745, L=6, o=0.7, fx="fade"),
     *[ic(k, 96, 930 + i * 100, 722, L=6, o=1.4 + i * 0.15, fx="pop") for i, k in
       enumerate(["Jewels_RubyJewel", "Jewels_EmeraldJewel", "Jewels_SapphireJewel"])],
     ic("Currency_DistilledEmotions_TimelostDistilledDespair", 96, 1240, 722, L=6, o=1.9, fx="pop"),
     P('<div class=serif style="font-size:42px;font-weight:900;color:#f0e2bd">ジュエルのエモーション</div>', 1350, 745, L=6, o=2.1, fx="fade")],
    tail=0.6, still_line=(6, 3.0),
)

# --- 3 枚目: 心配 → 目次の 7 つの札 -------------------------------------------------------------------
_toc = ["新しいクラフト", "フラックス", "フラクチャーまわり", "合金", "ジュエルのエモーション", "小ネタ", "まとめ"]

S0_TOC = Slide(
    "0-03-toc", "今日の流れ", "",
    [("z", "初心者でも、ついていけるか心配なのだ…。", "「？」が揺れる"),
     ("m", "大丈夫。言葉の意味から説明するから。7 つの章に分けて、順に見ていくわね。", "「言葉の意味から説明」→ 7 つの札が順に出る")],
    [P(mystery(220), 850, 300, L=0, o=0.1, fx="zoom", out_L=1),
     big("初心者でも<br>ついていける…？", 560, 600, 800, L=0, o=0.5, fx="up", out_L=1, style="text-align:center"),
     cap("言葉の意味から 説明します", 110, 90, 1400, L=1, o=0.3, fx="down", se="plaque"),
     *[plq(t, 110 + (i // 4) * 880, 260 + (i % 4) * 150, 800, num="①②③④⑤⑥⑦"[i], L=1, o=1.6 + i * 0.35,
           fx="left" if i < 4 else "right", pulse=True) for i, t in enumerate(_toc)]],
    tail=1.2,
)

SLIDES = [S0_TITLE, S0_TOP3, S0_TOC]

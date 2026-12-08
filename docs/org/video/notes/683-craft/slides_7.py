"""7 章 まとめ (script-v2.md の 7 章、8 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。"""

from anim_kit import P, ic, plq
from anim_lib import Slide, at_word
from slides_0 import stamp

CH = "⑦ まとめ"


def mk(lines, sid):
    return lambda L, word, lead=0.0: at_word(sid, L, lines[L][1], word, lead)


def S(sid, head, lines, build, **kw) -> Slide:
    return Slide(sid, CH, head, lines, build(mk(lines, sid)), **kw)


def row(n: str, icon: str, title: str, sub: str, y: int, **kw) -> list[str]:
    return [ic(icon, 130, 110, y, **kw),
            P(f'<div style="display:flex;align-items:baseline;gap:28px"><span class=serif style="font-size:56px;font-weight:900;color:#ffd36b;'
              f'text-shadow:0 3px 0 #000">{n} {title}</span><span style="font-size:38px;font-weight:700;color:#f0e2bd">{sub}</span></div>',
              270, y + 30, 1560, fx="left", **{k: v for k, v in kw.items() if k != "fx"})]


_sum = [("m", "今回紹介するのは、ここまでよ。", "まとめの見出し"),
        ("z", "いっぱいあったのだ。おさらいしてほしいのだ！", "（間）"),
        ("m", "大きいのは 3 つ。1 つ目は新しいクラフト素材。城の宝物庫で見つかって、選んだ MOD をフラクチャー MOD に置き換えられるわ。", "① 新しいクラフト素材"),
        ("m", "2 つ目はフラックス。耐性をまとめて変えるのではなく、1 つずつ変わるようになるわ。", "② フラックス"),
        ("m", "3 つ目はフラクチャーまわり。フラクチャーオーブには、フラクチャーできる MOD が 4 つ要るようになるの。", "③ フラクチャーまわり"),
        ("z", "アストリッドの変更も、忘れないようにするのだ。", "＋ アストリッドの創造性")]
S7_SUM = S("7-01-summary", "おさらい：大きいのは<em>3 つ</em>", _sum, lambda w: [
    plq("今回はここまで", 1400, 120, 420, L=0, o=0.2, fx="right", style="text-align:center"),
    *row("①", "conq_CrimsonIron", "新しいクラフト素材", "宝物庫で見つかる・選んだ MOD をフラクチャー MOD に", 250, L=2, o=w(2, "1 つ目", -0.2), se="head"),
    *row("②", "flux_cold", "フラックス", "まとめて → 1 つずつ", 400, L=3, o=0.1, se="head"),
    *row("③", "fracture", "フラクチャーまわり", "フラクチャーできる MOD が 4 つ要る", 550, L=4, o=0.1, se="head"),
    *row("＋", "rune__Astrid's Creativity", "アストリッドの創造性", "ソケット固定に", 700, L=5, o=w(5, "アストリッド", -0.3))])

_end = [("m", "細かい動きは、実装されたら色々試してみる予定よ。ExileDesk も 1.0.0 に合わせて直していくわね。", "「実装されたら試す」・ExileDesk も 1.0.0 に"),
        ("z", "見てくれてありがとうなのだ！", "「ありがとう」")]
S7_END = S("7-02-end", "", _end, lambda w: [
    stamp("実装されたら 色々試す！", 560, 200, 64, L=0, o=w(0, "色々試して", -0.3), fx="zoom", d=0.45),
    P('<div class=serif style="text-align:center;font-size:110px;font-weight:900;color:#ffd36b;text-shadow:0 0 40px #f80,0 6px 0 #000">ExileDesk</div>',
      0, 400, 1920, L=0, o=w(0, "ExileDesk", -0.3), fx="zoom", d=0.8, se="title"),
    P('<div class=serif style="text-align:center;font-size:50px;font-weight:900;color:#f0e2bd">も 1.0.0 に合わせて直していきます</div>',
      0, 560, 1920, L=0, o=w(0, "合わせて", -0.3), fx="up"),
    P('<div class=serif style="text-align:center;font-size:80px;font-weight:900;color:#fff1b8;text-shadow:0 4px 0 #000">見てくれて ありがとう！</div>',
      0, 680, 1920, L=1, o=0.1, fx="pop", pulse=True, se="complete")])

SLIDES = [S7_SUM, S7_END]

"""7 章 まとめ (script-v2.md の 7 章、11 行)。台詞 z = ずんだもん、m = めたん。
部品は「行 L の o 秒後」に出る。字幕と顔に隠れる y 880 より下・左下には置かない。"""

from anim_kit import P, ic, ic_uri, plq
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
        ("m", "この動画が役に立ったら、高評価とチャンネル登録をしてくれると嬉しいわ。1.0.0 のクラフトを試した動画も出していく予定よ。", "👍 高評価・チャンネル登録のボタン"),
        ("z", "クラフト仲間にも教えてあげてほしいのだ！ 分からない所や知りたい事は、コメントで教えてほしいのだ。", "仲間に教える・コメント"),
        ("m", "それじゃあ、また次の動画で会いましょう。", "また次の動画で"),
        ("z", "見てくれてありがとうなのだ！", "「ありがとう」")]

_PILL = "box-sizing:border-box;text-align:center;border-radius:999px;padding:22px 52px;font-size:58px;font-weight:900;white-space:nowrap;box-shadow:0 6px 24px #000"


def _button(inner: str, style: str, x: int, y: int, L: int, o: float, press: float, after: str = "", **kw) -> list[str]:
    """ボタン: o 秒後に弾んで出て、press 秒後に押される (中の部品が縮んで戻る)。after = 押した後に重ねる見た目。"""
    pushed = P(f'<div style="{_PILL};{style}">{inner}</div>', 0, 0, L=L, o=press, fx="press", d=0.5, style="position:relative")
    out = [P(pushed, x, y, L=L, o=o, fx="pop", **kw)]
    if after:
        out.append(P(f'<div style="{_PILL};{after}</div>', x, y, L=L, o=press + 0.15, fx="fade", d=0.3))
    return out


def _end_parts(w) -> list[str]:
    serif = "class=serif style=\"text-align:center;font-weight:900;text-shadow:0 4px 0 #000;"
    like, sub = w(1, "高評価", -0.3), w(1, "チャンネル登録", -0.3)
    return [
        stamp("実装されたら 色々試す！", 560, 200, 64, L=0, o=w(0, "色々試して", -0.3), fx="zoom", d=0.45, out_L=1, out_o=-0.1),
        P('<div class=serif style="text-align:center;font-size:110px;font-weight:900;color:#ffd36b;text-shadow:0 0 40px #f80,0 6px 0 #000">ExileDesk</div>',
          0, 400, 1920, L=0, o=w(0, "ExileDesk", -0.3), fx="zoom", d=0.8, se="title", out_L=1, out_o=-0.1),
        P('<div class=serif style="text-align:center;font-size:50px;font-weight:900;color:#f0e2bd">も 1.0.0 に合わせて直していきます</div>',
          0, 560, 1920, L=0, o=w(0, "合わせて", -0.3), fx="up", out_L=1, out_o=-0.1),
        # 高評価 (押すと青い 👍) とチャンネル登録 (押すと「登録済み」)
        *_button("👍 高評価", "background:#2a2a2a;color:#fff;border:3px solid #555", 360, 260, 1, like, like + 0.6,
                 "background:#2a2a2a;color:#3ea6ff;border:3px solid #3ea6ff\">👍 高評価", se="plaque"),
        P(f'<img src="{ic_uri("chocobanana_icon_flat")}" style="width:130px;height:130px;border-radius:50%;box-shadow:0 0 0 4px #fff2">',
          880, 250, L=1, o=sub - 0.1, fx="pop"),
        *_button("チャンネル登録", "width:520px;background:#f1f1f1;color:#0f0f0f;border:3px solid #f1f1f1", 1040, 260, 1, sub, sub + 0.7,
                 "width:520px;background:#3a3a3a;color:#f1f1f1;border:3px solid #3a3a3a\">🔔 登録済み", se="complete"),
        P(f'<div {serif}font-size:50px;color:#f0e2bd">1.0.0 のクラフトを試した動画も 出していく予定</div>', 0, 470, 1920,
          L=1, o=w(1, "試した", -0.3), fx="up", out_L=2, out_o=-0.1),
        P(f'<div {serif}font-size:58px;color:#ffd36b">クラフト仲間にも 教えてあげてね</div>', 0, 450, 1920,
          L=2, o=w(2, "クラフト仲間", -0.3), fx="up", out_L=3, out_o=-0.1),
        P(f'<div {serif}font-size:50px;color:#f0e2bd">💬 分からない所・知りたい事は コメントへ</div>', 0, 560, 1920,
          L=2, o=w(2, "コメント", -0.4), fx="up", out_L=3, out_o=-0.1),
        P(f'<div {serif}font-size:70px;color:#ffd36b">また次の動画で！</div>', 0, 480, 1920, L=3, o=w(3, "次の動画", -0.3), fx="zoom"),
        P('<div class=serif style="text-align:center;font-size:80px;font-weight:900;color:#fff1b8;text-shadow:0 4px 0 #000">見てくれて ありがとう！</div>',
          0, 680, 1920, L=4, o=0.1, fx="pop", pulse=True, se="complete")]


S7_END = S("7-02-end", "", _end, _end_parts)

SLIDES = [S7_SUM, S7_END]

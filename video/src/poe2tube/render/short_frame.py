"""ショート (縦 1080x1920) の 1 フレーム: 横長フレームのパネルを切り出して縦に組み直す (ADR 005).

- 上: 「本編は関連動画から」の帯 (出しっぱなし) + ショートの題
- 中: 横長フレームのパネル部分 (クラフト画面・クイズのカード・結果の文字) を拡大
- 下: 立ち絵 2 人 + 大きい字幕 (折り返し)
"""

from __future__ import annotations

from PIL import Image, ImageDraw

from poe2tube.render.draw import pill
from poe2tube.render.overlay_fx import draw_countdown, draw_emphasis_text, tight_spaces
from poe2tube.render.palette import ACCENT, INK, WHITE, font
from poe2tube.render.tachie import render_tachie
from poe2tube.script.model import Emotion, Line, Speaker

SW, SH = 1080, 1920
PANEL_SRC = (300, 100, 1620, 890)  # 横長フレームのパネル (stage は少し広い) を全部含む範囲
PANEL_Y = 300
BANNER = "▶ 本編は関連動画から"
CHAR_H = 640
FOOT_H = 880  # 録画の縦の窓 (PANEL_Y から)
FOOT_TELOP_H = 300  # 録画の時の字幕の枠 (窓のすぐ下)
FOOT_CHAR_H = 460  # 録画の時の立ち絵 (字幕の下、頭が枠に少しかかる)
TELOP_Y0, TELOP_Y1 = 1560, 1880
WRAP = 15  # 字幕 1 行の字数の目安


PUNCT = "、。！？…"
PARTICLES = "はがをにでもへと"
SENTENCE_END = "。！？"


def _in_quote(rest: str, i: int) -> bool:
    """i 字目の前で折ると「」の中で切れるか (kyohei 2026-10-17「読みやすいように改行」)."""
    return rest[:i].count("「") > rest[:i].count("」")


def _break_points(rest: str, cut: int) -> list[list[int]]:
    """折ってよい位置の候補: 句読点の後 (前後 6 字) → 助詞の後 (前後 4 字)。「」の中は折らない."""
    punct = [i + 1 for i in range(max(1, cut - 6), min(len(rest) - 1, cut + 6)) if rest[i] in PUNCT]
    particle = [
        i + 1
        for i in range(max(1, cut - 4), min(len(rest) - 1, cut + 4))
        if rest[i] in PARTICLES and not ("ぁ" <= rest[i + 1] <= "ゖ") and rest[i + 1] not in PUNCT
    ]
    return [[i for i in c if not _in_quote(rest, i)] for c in (punct, particle)]


def _sentence_split(text: str, width: int) -> list[str] | None:
    """2 行で済む文に「。」などの区切りがあれば、そこで分ける (どちらも 6 字以上・行に収まる時)."""
    ends = [
        i + 1
        for i, ch in enumerate(text[:-1])
        if ch in SENTENCE_END and text[i + 1] not in PUNCT + "）」" and not _in_quote(text, i + 1)
    ]
    fit = [i for i in ends if 6 <= i <= width + 3 and 6 <= len(text) - i <= width + 3]
    if not fit:
        return None
    cut = min(fit, key=lambda i: abs(i - len(text) / 2))
    return [text[:cut], text[cut:]]


def _not_in_word(rest: str, cut: int) -> int:
    """英字・数字の並び (MOD・T1 等) の途中では折らない。並びの前か後の近い方へずらす."""

    def word(ch: str) -> bool:
        return ch.isascii() and (ch.isalnum() or ch in "+-%.")

    if not 0 < cut < len(rest) or not (word(rest[cut - 1]) and word(rest[cut])):
        return cut
    start, end = cut, cut
    while start > 0 and word(rest[start - 1]):
        start -= 1
    while end < len(rest) and word(rest[end]):
        end += 1
    return start if start > 0 and cut - start <= end - cut else end


def wrap_text(text: str, width: int = WRAP, max_rows: int = 3) -> list[str]:
    """だいたい同じ長さの行に割る。句読点か助詞の後で折り、行頭に句読点を置かない."""
    text = text.strip()
    if len(text) <= width:
        return [text]
    rows = min(max_rows, -(-len(text) // width))
    if rows == 2 and (split := _sentence_split(text, width)):
        return split
    target = -(-len(text) // rows)
    out: list[str] = []
    rest = text
    while rest and len(out) < rows - 1:
        cut = min(target, len(rest))
        left = rows - len(out) - 1  # この行の後に残る行数
        for cand in _break_points(rest, cut):
            fit = [i for i in cand if i <= width + 3 and len(rest) - i <= (width + 3) * left]
            if fit:
                cut = min(fit, key=lambda i: abs(i - target))
                break
        cut = _not_in_word(rest, cut)
        if _in_quote(rest, cut):  # 候補が無くて「」の中に落ちた時は、「 の前か 」の後へ
            start, end = rest.rfind("「", 0, cut), rest.find("」", cut) + 1
            cut = start if start >= 4 else end or cut
        while cut < len(rest) and rest[cut] in PUNCT + "）」":
            cut += 1  # 行頭に句読点を置かない
        out.append(rest[:cut])
        rest = rest[cut:]
    if rest:
        out.append(rest)
    return out


def _header(img: Image.Image, title: str | None) -> None:
    d = ImageDraw.Draw(img)
    d.rectangle((0, 0, SW, 110), fill=ACCENT)
    d.text((SW // 2, 55), BANNER, font=font(48), fill=WHITE, anchor="mm")
    if title:
        for i, ln in enumerate(wrap_text(title, 16, 2)):
            d.text((SW // 2, 170 + i * 76), ln, font=font(62), fill=INK, anchor="mm")


def _characters(
    img: Image.Image, line: Line, mouth: int, char_h: int = CHAR_H, bottom: int = TELOP_Y0 + 40
) -> None:
    speakers: tuple[tuple[Speaker, int], ...] = (("metan", 20), ("zundamon", SW - 20))
    for speaker, x_anchor in speakers:
        speaking = speaker == line.speaker
        emotion: Emotion = line.emotion if speaking else "normal"
        h = char_h if speaking else int(char_h * 0.9)
        im = render_tachie(speaker, emotion, mouth if speaking else 0, h)
        if not speaking:
            im = im.copy()
            im.putalpha(im.getchannel("A").point(lambda a: int(a * 0.75)))
        x = x_anchor if speaker == "metan" else x_anchor - im.width
        img.alpha_composite(im, (x, bottom - im.height))


def _telop(img: Image.Image, line: Line, y0: int = TELOP_Y0, y1: int = TELOP_Y1) -> None:
    d = ImageDraw.Draw(img)
    color = (46, 160, 67) if line.speaker == "zundamon" else (214, 90, 160)
    d.rounded_rectangle((30, y0, SW - 30, y1), 32, fill=WHITE, outline=color, width=6)
    name = "ずんだもん" if line.speaker == "zundamon" else "四国めたん"
    pill(img, (60, y0 - 28), name, color, size=30)
    rows = wrap_text(tight_spaces(line.text))
    step = 92
    top = (y0 + y1) // 2 - step * (len(rows) - 1) // 2
    for i, row in enumerate(rows):
        draw_emphasis_text(img, row, (SW // 2, top + i * step), SW - 120)


def footage_window(static: Image.Image, focus: tuple[float, float, float, float]) -> Image.Image:
    """録画を縦の窓 (SW x FOOT_H) に大きく切り出す (オーナー 11-25「縦画面だから…上手い事」).

    横は全体の 7 割ほどを切る。寄っていない (全体) 時はボタンのある左を残し、寄るほど真ん中へ
    (寄りはなめらかに動くので切り出す所もなめらかに動く)。
    """
    cw = round(static.height * SW / FOOT_H)
    zoomed = 1.0 - (focus[2] - focus[0]) / 1920
    e = min(1.0, max(0.0, zoomed / 0.15))
    x0 = round((static.width - cw) * 0.5 * e)
    win = static.crop((x0, 0, x0 + cw, static.height))
    return win.resize((SW, FOOT_H), Image.Resampling.LANCZOS)


def compose_short(
    static: Image.Image,
    line: Line,
    mouth: int,
    title: str | None,
    countdown: int | None = None,
    focus: tuple[float, float, float, float] = (0, 0, 1920, 1080),
) -> Image.Image:
    """``static`` は横長の下地 + パネル (+ 結果の文字)。立ち絵・字幕は描かないで渡す.

    ``focus`` は録画の寄る枠 (元の 1920x1080 の座標)。縦の切り出す所を決める.
    """
    img = Image.new("RGBA", (SW, SH), (255, 255, 255, 255))
    _header(img, title)
    if line.scene.kind == "footage":
        # 録画: 窓 → すぐ下に字幕 → その下に 2 人 (字幕の枠に少しかかってよい、オーナー 11-25)
        img.alpha_composite(footage_window(static, focus), (0, PANEL_Y))
        y0 = PANEL_Y + FOOT_H + 40
        _telop(img, line, y0, y0 + FOOT_TELOP_H)
        _characters(img, line, mouth, FOOT_CHAR_H, SH + 40)
        return img
    if line.scene.kind != "talk":  # 他は横長フレームのパネルの範囲を
        panel = static.crop(PANEL_SRC)
        k = SW / panel.width
        panel = panel.resize((SW, int(panel.height * k)), Image.Resampling.LANCZOS)
        img.alpha_composite(panel, (0, PANEL_Y))
    _characters(img, line, mouth)
    if countdown is not None:  # 2 人の間の空き (カードに被せない)
        draw_countdown(img, countdown, (SW // 2, 1230), 300)
    _telop(img, line)
    return img

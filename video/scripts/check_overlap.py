"""動く絵 (anim_lib の Slide) の部品の重なりを見張る (オーナー 12-09「文字に対して重なってる部分がある これ機械チェックで見破れんかな」)。

絵を撮るのと同じ HTML (anim_lib.slide_html) を Chrome で開き、0.2 秒ごとに止めて、
見えている部品ごとの「中身の箱」(字の行・アイコン・背景や枠のある箱) を取り、別の部品の箱と重なったら一覧に出す。
動きの途中も見る (出てくる途中・消える途中も、不透明度 0.15 を超えていれば数える)。
- 画面の枠 (端から 40px) にかかる部品、字幕の帯 (y 880 より下) と左下の顔 (x 340 まで・y 840 より下) に入る部品も出す。
- わざと重ねる部品は P(..., ok="訳") の印 (data-ok) で外す (光る枠・薄める幕・打ち消し線・アイコンに打つ ✕ など)。
- 箱は MARGIN px 広げて比べる (枠の光や影でくっついて見える物も拾う)。
- 名前のずれ: data-term="鍵" の付いた名前 (小ネタの名前など) が、全部の章で鍵ごとに同じ字か。
- 空の画面: 見出し以外に何も出ていない時間が 2 秒続く所。
- 改行: 字の塊ごとに、<br> の無い所での折り返しと 1〜2 字だけの行 (泣き別れ) を出す (絵の側で字を小さくしても直らなかった物)。

使い方 (video/.venv/Scripts/python.exe -I で):
  check_overlap.py <slides_*.py のある所> [絵の id の頭...] [--out 一覧.md]
重なりが 1 つでもあれば終わりのコード 1。
"""

# ruff: noqa: E501  (中の JS と日本語の説明は 1 行が長い)
from __future__ import annotations

import importlib
import os
import re
import sys
from pathlib import Path
from typing import Any

STEP = 0.2  # 止める間隔 (秒)
MARGIN = 8  # 箱を広げる幅 (px)
VIS = 0.15  # これより薄い物は数えない
SUB_Y, FACE_X, FACE_Y = 880, 340, 840  # 字幕の帯と左下の顔 (anim_lib の決まり)
VW, VH = 1920, 1080  # 画面の大きさ (--short = 縦 1080x1920)
EDGE = 40  # 画面の枠 (inset 22px + 縁) より内に収める
EDGES = (EDGE, EDGE, EDGE)  # 左・上・右の端 (ショートは short_layout.SHORT_SAFE の置かない枠、決まり 8)
EMPTY_S = 2.0  # 見出しだけの画面がこの秒より長いと出す
EDGE_REST = 3  # 端にかかったまま 3 コマ (0.6 秒) 以上いたら出す

# 部品ごとの中身の箱: [x1, y1, x2, y2, 種類 (t 字 / i アイコン / b 箱)]
_JS = r"""
() => {
 const vis = e => { let o = 1; for (let n = e; n && n !== document.body; n = n.parentElement) {
   const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden') return 0; o *= +s.opacity; } return o; };
 const parts = [...document.querySelectorAll('[data-fx]')].filter(e => !e.parentElement.closest('[data-fx]'));  // ショートは箱 (Z) で包むので body の直下に限らない
 return parts.map((p, i) => {
  const boxes = [];
  const w = document.createTreeWalker(p, NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { if (!n.textContent.trim() || vis(n.parentElement) <= %VIS%) continue;
   const r = document.createRange(); r.selectNodeContents(n);
   for (const b of r.getClientRects()) if (b.width > 1) boxes.push([b.left, b.top, b.right, b.bottom, 't']); }
  p.querySelectorAll('img,svg').forEach(m => { if (vis(m) > %VIS%) { const b = m.getBoundingClientRect(); boxes.push([b.left, b.top, b.right, b.bottom, 'i']); } });
  [p, ...p.querySelectorAll('*')].forEach(el => { if (el.tagName === 'IMG' || el.closest('svg')) return;
   const s = getComputedStyle(el);
   const deco = s.backgroundImage !== 'none' || s.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(s.borderTopWidth) > 0;
   if (deco && vis(el) > %VIS%) { const b = el.getBoundingClientRect(); if (b.width > 2 && b.height > 2) boxes.push([b.left, b.top, b.right, b.bottom, 'b']); } });
  const img = p.querySelector('img');
  const name = (p.textContent.trim().replace(/\s+/g, ' ').slice(0, 26)) || (img && img.alt ? 'アイコン ' + img.alt : '部品 ' + i);
  return { i, name, ok: p.dataset.ok !== undefined, head: p.classList.contains('ch') || p.classList.contains('h'), boxes };
 });
}
""".replace("%VIS%", str(VIS))


def _hit(a: list[Any], b: list[Any]) -> bool:
    return bool(
        a[0] - MARGIN < b[2]
        and b[0] - MARGIN < a[2]
        and a[1] - MARGIN < b[3]
        and b[1] - MARGIN < a[3]
    )


def _kind(a: str, b: str) -> str:
    if "t" in (a, b):
        return "字に重なる"
    return "アイコンどうし" if a == b == "i" else "箱に重なる"


def check(sl: Any, html: str, page: Any) -> list[str]:
    """絵 1 枚を見て、重なりの行 (時刻つき) を返す。"""
    page.set_content(html)
    page.wait_for_timeout(200)
    found: dict[tuple[str, str, str], list[float]] = {}
    # 改行 (オーナー 12-09「機械チェックにこれも足して」): 絵の側 (anim_lib の __fitReport) が字を小さくしても直らなかった塊
    wraps = page.evaluate("() => window.__fitReport ? window.__fitReport() : []")
    out = [
        f"| {sl.id} | 行 {w['L']} | 改行: {w['why']} | {' / '.join(w['lines'])[:60]} | |"
        for w in wraps
    ]
    t = 0.0
    empty: list[float] = []  # 見出し以外に何も出ていない時刻
    while t <= sl.dur():
        page.evaluate(f"seek({t})")
        parts = page.evaluate(_JS)
        for p in parts:
            for b in p["boxes"]:
                if b[2] - b[0] < 1600 and (
                    b[0] < EDGES[0] or b[1] < EDGES[1] or b[2] > VW - EDGES[2]
                ):  # 画面いっぱいの背景は外す
                    found.setdefault((p["name"], "画面の端 (枠)", "端"), []).append(t)
                    break
                if b[3] > SUB_Y or (b[0] < FACE_X and b[3] > FACE_Y):
                    found.setdefault((p["name"], "字幕・顔の場所", "帯"), []).append(t)
                    break
        live = [p for p in parts if p["boxes"] and not p["ok"]]
        if not any(p["boxes"] and not p["head"] for p in parts):
            empty.append(round(t, 1))
        for i, a in enumerate(live):
            for b in live[i + 1 :]:
                if a["head"] and b["head"]:  # 章の名前と見出しは決まった並び (上下に接するだけ)
                    continue
                pair = next(
                    ((x[4], y[4]) for x in a["boxes"] for y in b["boxes"] if _hit(x, y)), None
                )
                if pair:
                    found.setdefault((a["name"], b["name"], _kind(*pair)), []).append(round(t, 1))
        t = round(t + STEP, 2)
    out += _gaps(sl.id, empty)
    return out + [
        f"| {sl.id} | {ts[0]:.1f}〜{ts[-1]:.1f} 秒 | {k} | {a} | {b} |"
        for (a, b, k), ts in sorted(found.items(), key=lambda kv: kv[1][0])
        if k != "端" or len(ts) >= EDGE_REST  # 出入りの動きの途中 (1〜2 コマ) は数えない
    ]


def _gaps(sid: str, ts: list[float]) -> list[str]:
    """空の画面 (12-09 章 3 の終わりで見出しだけが 6 秒): 見出し以外が何も無い時間が EMPTY_S 秒続いたら出す。"""
    rows: list[str] = []
    run: list[float] = []
    for t in ts + [-1.0]:
        if run and abs(t - run[-1] - STEP) < 1e-6:
            run.append(t)
            continue
        if run and run[-1] - run[0] >= EMPTY_S:
            rows.append(f"| {sid} | {run[0]:.1f}〜{run[-1]:.1f} 秒 | 空の画面 | 見出しだけ | |")
        run = [t]
    return rows


_TERM = re.compile(r'data-term="([^"]+)">([^<]*)<')


def terms(slides: list[Any], html: Any) -> list[str]:
    """名前のずれ (ブラック 12-09「章をまたいで小ネタの名前が同じか」): 全部の絵の data-term="鍵" の字が鍵ごとに 1 つか。
    頭で絞っても全部の章を見る (ずれは章をまたいで起きる)。"""
    seen: dict[str, dict[str, list[str]]] = {}
    for sl in slides:
        for key, text in _TERM.findall(html(sl)):
            seen.setdefault(key, {}).setdefault(text, []).append(sl.id)
    return [
        f"| {'・'.join(sorted({i for ids in v.values() for i in ids}))[:60]} | - | 名前のずれ {k} | {' ⇄ '.join(v)} | |"
        for k, v in seen.items()
        if len(v) > 1
    ]


def main() -> int:
    args = sys.argv[1:]
    out = None
    if "--out" in args:
        i = args.index("--out")
        out = Path(args[i + 1])
        args = args[:i] + args[i + 2 :]  # 場所の書き方 (/ と \) が変わっても残らないよう、番号で外す
    if (
        "--short" in args
    ):  # ショート: 絵は y 1440 まで (下は字幕と 2 人、anim_lib / compose.py の置き場)。顔の場所は字幕の下なので帯と同じ
        global SUB_Y, FACE_X, FACE_Y, VW, VH
        args = [a for a in args if a != "--short"]
        os.environ["V683_SHORT"] = "1"
        SUB_Y, FACE_X, FACE_Y, VW, VH = 1440, 0, 1440, 1080, 1920
    here = Path(args[0]).resolve()
    sys.path.insert(0, str(here))
    if os.environ.get("V683_SHORT") == "1" and (here / "short_layout.py").exists():
        # 12-09 から: スマホの YouTube の字・ボタンに被らない置かない枠の内 (左・上・右) と、字幕の名前の札より上に絵を収める
        global EDGES
        lay = importlib.import_module("short_layout")
        EDGES = (lay.X0, lay.Y0, lay.VW - lay.X1)
        SUB_Y = FACE_Y = lay.TELOP[1] - lay.NAME_H
    pre = args[1:]
    from anim_lib import slide_html  # type: ignore[import-not-found]  # noqa: PLC0415
    from playwright.sync_api import sync_playwright  # noqa: PLC0415

    slides: list[Any] = []
    names = (
        ["slides_short"]
        if os.environ.get("V683_SHORT") == "1"
        else [f"slides_{n}" for n in range(20)]  # 章 10 から先も見る (12-24 エンドゲームのコンテンツ 13 章)。無い番号は飛ばす
    )
    for name in names:
        if (here / f"{name}.py").exists():
            slides += importlib.import_module(name).SLIDES
    rows: list[str] = terms(slides, slide_html)
    slides = [s for s in slides if not pre or any(s.id.startswith(p) for p in pre)]
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome")
        for sl in slides:  # 絵ごとに新しいページ (前の絵の動きが残らないよう)
            page = br.new_page(viewport={"width": VW, "height": VH})
            rows += check(sl, slide_html(sl), page)
            page.close()
        br.close()
    text = "\n".join(
        [
            "| 絵 | 時刻 | 種類 | 部品 A | 部品 B |",
            "|---|---|---|---|---|",
            *rows,
            "",
            f"重なり {len(rows)} か所 ({len(slides)} 枚)",
        ]
    )
    if out:
        out.write_text(text + "\n", encoding="utf-8")
    sys.stdout.buffer.write((text + "\n").encode("utf-8"))
    return 1 if rows else 0


if __name__ == "__main__":
    sys.exit(main())

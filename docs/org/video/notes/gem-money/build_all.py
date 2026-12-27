"""全部の絵を並べて書き出す + 台本 (script-all.md) を作る。

使い方 (video/.venv/Scripts/python.exe -I で):
  build_all.py [絵の id の頭 (例 1- 3-02)...] [--script-only] [--jobs N]
進み具合は progress/video-100tech-run.log へ 1 絵ごとに 1 行。
"""

from __future__ import annotations

import importlib
import sys
import time
from concurrent.futures import ProcessPoolExecutor, as_completed
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
LOG = Path("C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_9865418d-e8cb-4994-9a7a-d3d368e4355a/progress/video-gem-money-run.log")
WHO = {"z": "ずんだもん", "m": "めたん"}


def load():
    import os  # noqa: PLC0415

    if os.environ.get("V683_SHORT") == "1":  # ショート (縦) は slides_short.py だけ
        return list(importlib.import_module("slides_short").SLIDES)
    out = []
    for name in [f"slides_{n}" for n in range(10)]:  # 台本 v2 (章ごと)。前の slides_a/b/c は使わない
        if (HERE / f"{name}.py").exists():
            try:
                out += importlib.import_module(name).SLIDES
            except Exception as e:  # noqa: BLE001  章ごとに並べて組む間、書きかけの章で他の章を止めない (その章は外して知らせる)
                if os.environ.get("GEM_STRICT") == "1":
                    raise
                print(f"[build_all] {name} を読めない ({type(e).__name__}: {str(e)[:120]})。この章は外した", file=sys.stderr)
    return out


def log(msg: str) -> None:
    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"{time.strftime('%H:%M')} {msg}\n")


def work(sid: str) -> str:
    from anim_lib import render_slide  # noqa: PLC0415

    sl = next(s for s in load() if s.id == sid)
    t0 = time.time()
    render_slide(sl)
    return f"{sid} 済み ({time.time() - t0:.0f} 秒、{sl.dur():.1f} 秒の絵)"


def write_script(slides) -> None:
    lines = ["# 絵と台詞の並び — 寝る前にコネるだけの簡単クラフト入門編 (build_all.py が書く。台本の正は script-all.md)", "",
             "ずんだもん (質問役) × 四国めたん (解説役)。秒は声 (voice.json) の長さから。",
             "絵 = `img/<id>.mp4` (止めた 1 枚 = `<id>-still.png`)。「この行で出る物・動き」= 台詞の行ごとに出る部品。", ""]
    total = 0.0
    for s in slides:
        st = s.starts()
        total += s.dur()
        lines += [f"## {s.id} ({s.dur():.1f} 秒)", "", "| 行 | 話す人 | 台詞 | この行で出る物・動き |", "|---|---|---|---|"]
        for i, (w, t, what) in enumerate(s.lines):
            lines.append(f"| {i + 1} ({st[i]:.1f} 秒〜) | {WHO[w]} | {t} | {what} |")
        lines.append("")
    lines.append(f"合計 約 {total / 60:.1f} 分 ({len(slides)} 枚)。")
    (HERE / "slides-all.md").write_text("\n".join(lines), encoding="utf-8")


def main() -> None:
    args = sys.argv[1:]
    import os  # noqa: PLC0415

    if "--low" in args:  # 確認用 (960x540)。子の process にも env で渡る
        os.environ["V683_LOW"] = "1"
    if "--short" in args:  # ショート (縦 1080x1920)
        os.environ["V683_SHORT"] = "1"
    jobs = 6
    if "--jobs" in args:
        jobs = int(args[args.index("--jobs") + 1])
        args = [a for a in args if a not in ("--jobs", str(jobs))]
    slides = load()
    if os.environ.get("V683_SHORT") != "1":
        write_script(slides)
    if "--script-only" in args:
        return
    pre = [a for a in args if not a.startswith("--")]
    ids = [s.id for s in slides if not pre or any(s.id.startswith(p) for p in pre)]
    log(f"回し始め: {len(ids)} 枚 ({jobs} 並列)")
    with ProcessPoolExecutor(jobs) as ex:
        futs = {ex.submit(work, i): i for i in ids}
        for f in as_completed(futs):
            try:
                log(f.result())
            except Exception as e:  # noqa: BLE001
                log(f"エラー {futs[f]}: {type(e).__name__} {str(e)[:150]}")
    log(f"済み: {len(ids)} 枚の回しが終わり")


if __name__ == "__main__":
    main()

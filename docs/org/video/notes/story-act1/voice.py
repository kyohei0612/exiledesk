"""台詞ごとに VOICEVOX で声を作り、wav のパスと長さを voice.json に残す。

ずんだもん 3・めたん 2 (感情はノーマル)。読みは normalize_speech (Line.spoken)、
速さは poe2tube の VoicevoxClient の決まり (1.2 倍、遅い声は目標の字/秒まで上げる)。
声は video/cache/voice/ に溜まる (同じ台詞は作り直さない)。

使い方: video/.venv/Scripts/python.exe -I voice.py
"""

from __future__ import annotations

import json
import sys
import time
import wave
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
LOG = Path("C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_fd79ad7d-db07-4f88-aec2-ec63c77667fe/progress/video-story-act1-run.log")
SPEAKER = {"z": "zundamon", "m": "metan"}


def log(msg: str) -> None:
    with LOG.open("a", encoding="utf-8") as f:
        f.write(f"{time.strftime('%H:%M')} {msg}\n")


def wav_sec(path: Path) -> float:
    with wave.open(str(path)) as w:
        return w.getnframes() / w.getframerate()


def main() -> None:
    import os  # noqa: PLC0415

    if "--short" in sys.argv:  # ショートの台詞 → voice_short.json
        os.environ["V683_SHORT"] = "1"
    from anim_lib import VOICE  # noqa: PLC0415
    from build_all import load  # noqa: PLC0415
    from poe2tube.audio.voicevox import VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.model import Line  # noqa: PLC0415

    vv = VoicevoxClient()
    vv.ensure_engine()
    out: dict[str, list[dict[str, object]]] = {}
    slides = load()
    log(f"声を作り始め: {sum(len(s.lines) for s in slides)} 行")
    for s in slides:
        rows = []
        for who, text, _ in s.lines:
            ln = Line.model_construct(speaker=SPEAKER[who], text=text, speech=None, emotion="normal", scene=None)
            p = vv.synthesize(ln)
            rows.append({"wav": p.relative_to(HERE.parents[4] / "video").as_posix(), "sec": round(wav_sec(p), 3), "spoken": ln.spoken})
        out[s.id] = rows
        log(f"声 {s.id} 済み ({len(rows)} 行、{sum(float(r['sec']) for r in rows):.1f} 秒)")
    VOICE.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    log("済み: 声を全部作り voice.json に書いた")


if __name__ == "__main__":
    main()

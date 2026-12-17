"""台詞ごとに VOICEVOX で声を作り、wav のパスと長さを voice.json に残す。

ずんだもん 3・めたん 2 (感情はノーマル)。読みは normalize_speech (Line.spoken)、
速さは poe2tube の VoicevoxClient の決まり (遅い声は目標の字/秒まで上げる) の上に、
アクト 3 では流して読む (オーナー 12-17「流れでボーカロイドらしく流して読んでおk　スピードも少し早くて」):
基準の速さ 1.2 → 1.32 (1.1 倍)・句読点の間 pauseLengthScale 1.0 → 0.5・声の前後の無音 0.1 → 0.05 秒。
声は video/cache/voice/ に溜まる (同じ台詞・同じ数値は作り直さない。数値はキャッシュの鍵に入れる)。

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
LOG = Path("C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_9865418d-e8cb-4994-9a7a-d3d368e4355a/progress/video-story-act3-run.log")
SPEAKER = {"z": "zundamon", "m": "metan"}
SPEED = 1.32  # 基準の速さ (共有の決まりの 1.2 の 1.1 倍)
PAUSE = 0.5  # 句読点の間 (pauseLengthScale)
EDGE = 0.05  # 声の前後の無音 (秒、prePhonemeLength・postPhonemeLength)


def flow(text: str) -> str:
    """声に渡す文から「」を外す (そこで止まらないように、オーナー 12-17「「」も空白あったでしょ」)。字幕の字は台本のまま。"""
    return text.replace("「", "").replace("」", "")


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

    import hashlib  # noqa: PLC0415

    from poe2tube.audio.voicevox import CACHE_DIR  # noqa: PLC0415

    class FlowClient(VoicevoxClient):
        """流して読む声 (句読点の間と前後の無音を短く)。数値はキャッシュの鍵に入れる。"""

        def cache_path(self, line: Line) -> Path:
            key = json.dumps([line.spoken, self.style_of(line), self.speed, "flow", PAUSE, EDGE], ensure_ascii=False)
            return CACHE_DIR / f"{line.speaker}_{hashlib.sha256(key.encode()).hexdigest()[:20]}.wav"

        def synthesize(self, line: Line) -> Path:
            path = self.cache_path(line)
            if path.exists():
                return path
            CACHE_DIR.mkdir(parents=True, exist_ok=True)
            style = self.style_of(line)
            query = self._post("/audio_query", params={"text": line.spoken, "speaker": style}).json()
            query["pauseLengthScale"] = PAUSE
            query["prePhonemeLength"] = query["postPhonemeLength"] = EDGE
            query["speedScale"] = self.speed_for(query, line.spoken)
            path.write_bytes(self._post("/synthesis", params={"speaker": style}, json_body=query).content)
            return path

    vv = FlowClient(speed=SPEED)
    vv.ensure_engine()
    out: dict[str, list[dict[str, object]]] = {}
    slides = load()
    log(f"声を作り始め: {sum(len(s.lines) for s in slides)} 行")
    for s in slides:
        rows = []
        for who, text, _ in s.lines:
            ln = Line.model_construct(speaker=SPEAKER[who], text=text, speech=flow(text), emotion="normal", scene=None)
            p = vv.synthesize(ln)
            rows.append({"wav": p.relative_to(HERE.parents[4] / "video").as_posix(), "sec": round(wav_sec(p), 3), "spoken": ln.spoken})
        out[s.id] = rows
        log(f"声 {s.id} 済み ({len(rows)} 行、{sum(float(r['sec']) for r in rows):.1f} 秒)")
    VOICE.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")
    log("済み: 声を全部作り voice.json に書いた")


if __name__ == "__main__":
    main()

"""(gem-money: story-endgame4/voice.py の写し + 読みの直し FIX_A) 台詞ごとに VOICEVOX で声を作り、wav のパスと長さを voice.json に残す。

ずんだもん 3・めたん 2 (感情はノーマル)。読みは normalize_speech (Line.spoken)、
速さは poe2tube の VoicevoxClient の決まり (遅い声は目標の字/秒まで上げる) の上に、
アクト 3 では流して読む (オーナー 12-17「流れでボーカロイドらしく流して読んでおk　スピードも少し早くて」):
基準の速さ 1.2 → 1.32 (1.1 倍)・句読点の間 pauseLengthScale 1.0 → 0.5・声の前後の無音 0.1 → 0.05 秒。
声は video/cache/voice/ に溜まる (同じ台詞・同じ数値は作り直さない。数値はキャッシュの鍵に入れる)。

使い方: video/.venv/Scripts/python.exe -I voice.py [絵の id の頭 (例 3-)...]
"""

from __future__ import annotations

import json
import sys
import time
import wave
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))
LOG = Path("C:/Users/kyohei/AppData/Roaming/Claude/side-session-notes/local_9865418d-e8cb-4994-9a7a-d3d368e4355a/progress/video-gem-money-run.log")
SPEAKER = {"z": "zundamon", "m": "metan"}
SPEED = 1.25  # 基準の速さ。アクト 3 は 1.32 (共有の決まりの 1.2 の 1.1 倍)。アクト 4 は オーナー 12-18「あと気持ちゆっくりでいい読むの」で 1.25 (約 5% ゆっくり、ショートも)
PAUSE = 0.5  # 句読点の間 (pauseLengthScale)
EDGE = 0.05  # 声の前後の無音 (秒、prePhonemeLength・postPhonemeLength)
STOP = 0.25  # 行の中の「。」の後に足す無音 (秒)。前後の息と合わせて約 0.35 秒 = 行の終わり (GAP 0.25 + 息) と同じ
# (オーナー 12-17「。では空白１つおいてもいいな　それでおｋとする」)


def flow(text: str) -> str:
    """声に渡す文から「」と「・」を外す (そこで止まらないように、オーナー 12-17「「」も空白あったでしょ」「・で空白いれなくておｋ」)。字幕の字は台本のまま。"""
    return text.replace("「", "").replace("」", "").replace("・", "")


def sentences(spoken: str) -> list[str]:
    """「。」までで区切る (句点の後だけ間を 1 つ置くため)。読む字の無い切れ端は捨てる。"""
    import re  # noqa: PLC0415

    parts = [p.strip() for p in re.findall(r"[^。]+。?", spoken)]
    return [p for p in parts if re.search(r"[^\s。、？！…・]", p)] or [spoken]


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
    import re  # noqa: PLC0415

    from build_all import load  # noqa: PLC0415
    from voice_ab import FIX_A  # noqa: PLC0415
    from accent_fix import fix as fix_accent  # noqa: PLC0415

    JOINED: dict[str, list[str]] = {}
    from poe2tube.audio.voicevox import VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.model import Line  # noqa: PLC0415

    import hashlib  # noqa: PLC0415

    from poe2tube.audio.voicevox import CACHE_DIR  # noqa: PLC0415

    class FlowClient(VoicevoxClient):
        """流して読む声 (句読点の間と前後の無音を短く)。数値はキャッシュの鍵に入れる。"""

        def cache_path(self, line: Line) -> Path:
            key = json.dumps([line.spoken, self.style_of(line), self.speed, "flow", PAUSE, EDGE, STOP, "join1"], ensure_ascii=False)  # join1 = accent_fix で句をつなぐ (12-28)
            return CACHE_DIR / f"{line.speaker}_{hashlib.sha256(key.encode()).hexdigest()[:20]}.wav"

        def synthesize(self, line: Line) -> Path:
            """文 (「。」まで) ごとに作り、文と文の間に STOP 秒の無音を挟んで 1 つの wav にする。
            速さは行全体で 1 回決める (文ごとに速さが揺れないように)。"""
            import io  # noqa: PLC0415

            path = self.cache_path(line)
            if path.exists():
                return path
            CACHE_DIR.mkdir(parents=True, exist_ok=True)
            style = self.style_of(line)
            whole = self._post("/audio_query", params={"text": line.spoken, "speaker": style}).json()
            speed = self.speed_for(whole, line.spoken)
            frames, params = [], None
            for i, part in enumerate(sentences(line.spoken)):
                q = self._post("/audio_query", params={"text": part, "speaker": style}).json()
                aps, joined = fix_accent(q["accent_phrases"])  # 1 つの言葉が割れる句をつなぐ (accent_fix.py)
                if joined:
                    q["accent_phrases"] = self._post("/mora_data", params={"speaker": style}, json_body=aps).json()
                    JOINED.setdefault(line.text, []).extend(joined)
                q["pauseLengthScale"] = PAUSE
                q["prePhonemeLength"] = q["postPhonemeLength"] = EDGE
                q["speedScale"] = speed
                with wave.open(io.BytesIO(self._post("/synthesis", params={"speaker": style}, json_body=q).content)) as w:
                    params = w.getparams()
                    if i:
                        frames.append(b"\0" * (int(w.getframerate() * STOP) * w.getsampwidth() * w.getnchannels()))
                    frames.append(w.readframes(w.getnframes()))
            assert params is not None
            with wave.open(str(path), "wb") as o:
                o.setparams(params)
                o.writeframes(b"".join(frames))
            return path

    vv = FlowClient(speed=SPEED)
    vv.ensure_engine()
    out: dict[str, list[dict[str, object]]] = {}
    pre = [x for x in sys.argv[1:] if not x.startswith("--")]  # 絵の id の頭 (例 3-)。指すとその絵だけ作り、voice.json の他の絵は残す
    slides = [s for s in load() if not pre or any(s.id.startswith(x) for x in pre)]
    log(f"声を作り始め: {sum(len(s.lines) for s in slides)} 行")
    for s in slides:
        rows = []
        for who, text, _ in s.lines:
            raw = flow(text)
            for w, r in FIX_A.items():  # 読みの直し (voice_ab.py と同じ。全章で読みとふりがなの違い 0)
                raw = re.sub(w, r, raw)
            ln = Line.model_construct(speaker=SPEAKER[who], text=text, speech=raw, emotion="normal", scene=None)
            p = vv.synthesize(ln)
            rows.append({"wav": p.relative_to(HERE.parents[4] / "video").as_posix(), "sec": round(wav_sec(p), 3), "spoken": ln.spoken})
        out[s.id] = rows
        for r, (_, text, _) in zip(rows, s.lines):
            if text in JOINED:
                r["joined"] = JOINED[text]
        log(f"声 {s.id} 済み ({len(rows)} 行、{sum(float(r['sec']) for r in rows):.1f} 秒)")
    import os  # noqa: PLC0415

    lock = VOICE.with_suffix(".lock")  # 章ごとに並べて回しても voice.json を同時に書かない
    for _ in range(600):
        try:
            fd = os.open(lock, os.O_CREAT | os.O_EXCL | os.O_WRONLY)
            break
        except FileExistsError:
            time.sleep(0.1)
    else:
        raise SystemExit("voice.lock が 60 秒外れない (前の回しが落ちたなら消す)")
    try:
        _write(out, pre)
    finally:
        os.close(fd)
        lock.unlink()
    log("済み: 声を全部作り voice.json に書いた")


def _write(out: dict, pre: list[str]) -> None:
    from anim_lib import VOICE  # noqa: PLC0415

    if pre and VOICE.exists():  # 章ごとに組む時: 他の章の行は消さずに足し込む
        old = json.loads(VOICE.read_text(encoding="utf-8"))
        old = {k: v for k, v in old.items() if not any(k.startswith(x) for x in pre)}
        out = {**old, **out}
    VOICE.write_text(json.dumps(out, ensure_ascii=False, indent=1), encoding="utf-8")


if __name__ == "__main__":
    main()

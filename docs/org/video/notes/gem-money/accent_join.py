"""1 つの言葉が 2 つ以上のアクセント句に割れる行を、句をつないで直す試し (ブラック 12-27「1-6・1-6b・6-22 の 3 行だけ」)。

audio_query の accent_phrases のうち、JOIN に書いた並び (句のカナ) を 1 つの句にまとめ、山 (accent) を置き直して、
/mora_data で高さと長さを付け直してから声にする。直す前と直した後の wav を video/cache/gem-money/accent-test/ に出す。
声の数値は voice_ab.py と同じ (速さ 1.25・句読点の間 0.5・前後 0.05・「。」の後 0.25 秒)。

使い方: video/.venv/Scripts/python.exe -I accent_join.py
"""

from __future__ import annotations

import copy
import io
import re
import sys
import wave
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))

from voice_ab import EDGE, FIX_A, OUT, PAUSE, STOP, STYLE, flow, load, sentences  # noqa: E402

# 行 → [(つなぐ句のカナの並び, つないだ句の山の位置 (何拍目の後で下がるか))]
JOIN = {
    "1-6": [(["オヨソジュウ", "ナナカミ"], 5)],  # およそじゅうな'なかみ (17 神)
    "1-6b": [(["サンジュウ", "ヨン", "カミクライ"], 6)],  # さんじゅうよ'んかみくらい (34 神くらい)
    "6-22": [(["スタッ", "シュニ"], 2)],  # スタ'ッシュに
}
DST = OUT / "accent-test"


def kana(ap: dict) -> str:
    return "".join(m["text"] for m in ap["moras"])


def join(aps: list[dict], seq: list[str], accent: int) -> tuple[list[dict], bool]:
    for i in range(len(aps) - len(seq) + 1):
        if [kana(a) for a in aps[i:i + len(seq)]] == seq:
            merged = copy.deepcopy(aps[i])
            merged["moras"] = [m for a in aps[i:i + len(seq)] for m in a["moras"]]
            merged["accent"] = accent
            merged["pause_mora"] = aps[i + len(seq) - 1].get("pause_mora")  # 句の間の息は最後の句の後だけ
            merged["is_interrogative"] = aps[i + len(seq) - 1].get("is_interrogative", False)
            return aps[:i] + [merged] + aps[i + len(seq):], True
    return aps, False


def main() -> None:
    from poe2tube.audio.voicevox import VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.reading import normalize_speech  # noqa: PLC0415

    vv = VoicevoxClient(speed=1.25)
    vv.ensure_engine()
    post = vv._post  # noqa: SLF001
    DST.mkdir(parents=True, exist_ok=True)
    rows = {r[0]: r for ch in "16" for r in load(ch)}
    for rid, joins in JOIN.items():
        _, who, text, _ = rows[rid]
        raw = flow(text)
        for w, r in FIX_A.items():
            raw = re.sub(w, r, raw)
        spoken = normalize_speech(raw)
        sp = STYLE[who]
        speed = vv.speed_for(post("/audio_query", params={"text": spoken, "speaker": sp}).json(), spoken)
        for tag in ("before", "after"):
            frames, params, done = [], None, []
            for i, part in enumerate(sentences(spoken)):
                q = post("/audio_query", params={"text": part, "speaker": sp}).json()
                if tag == "after":
                    aps, changed = q["accent_phrases"], False
                    for seq, acc in joins:
                        aps, hit = join(aps, seq, acc)
                        if hit:
                            done.append("".join(seq))
                        changed |= hit
                    if changed:
                        q["accent_phrases"] = post("/mora_data", params={"speaker": sp}, json_body=aps).json()
                q["pauseLengthScale"], q["prePhonemeLength"], q["postPhonemeLength"], q["speedScale"] = PAUSE, EDGE, EDGE, speed
                with wave.open(io.BytesIO(post("/synthesis", params={"speaker": sp}, json_body=q).content)) as w:
                    params = w.getparams()
                    if i:
                        frames.append(b"\0" * (int(w.getframerate() * STOP) * w.getsampwidth() * w.getnchannels()))
                    frames.append(w.readframes(w.getnframes()))
            assert params is not None
            dst = DST / f"{rid}-{tag}.wav"
            with wave.open(str(dst), "wb") as o:
                o.setparams(params)
                o.writeframes(b"".join(frames))
            if tag == "after":
                miss = [s for s, _ in joins if "".join(s) not in done]
                print(f"{rid}: つないだ {done}{' 見つからない ' + str(miss) if miss else ''} → {DST}", file=sys.stderr)


if __name__ == "__main__":
    main()

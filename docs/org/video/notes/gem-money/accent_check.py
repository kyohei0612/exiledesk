"""声 A の抑揚・区切りの怪しい所を、行の番号で挙げる (ブラック 12-27「数字の出る行 (神・%・回) と名前の長い行を中心に」)。

読み (カナ) は voice_ab.py の照らしで全章 違い 0。ここは読みではなく、VOICEVOX の audio_query の区切り (アクセント句) を見る:
- 数と数える言葉 (神・%・回・個・晩・ソケット・カオス) が別の句に割れている (「ろっ / かみ」のように数の後で切れる)
- 1 拍だけの句 (変な所で切れて聞こえやすい)
- カタカナの長い名前 (8 拍以上) を含む句の、アクセントの山 (accent) の位置
出る物: accent-check.md (怪しい行だけ、句の区切りを / で、山を ' で)。機械で見た候補なので、決めるのは耳で聞いてから。

使い方: video/.venv/Scripts/python.exe -I accent_check.py
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))

from voice_ab import FIX_A, STYLE, flow, load, sentences  # noqa: E402

COUNTERS = ("カミ", "パーセント", "カイ", "コ", "バン", "ソケット", "カオス", "コーキ")


def show(ap: dict) -> str:
    moras = [m["text"] for m in ap["moras"]]
    k = ap["accent"]
    return "".join(moras[:k]) + "'" + "".join(moras[k:])


def main() -> None:
    from poe2tube.audio.voicevox import VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.reading import normalize_speech  # noqa: PLC0415

    vv = VoicevoxClient(speed=1.25)
    vv.ensure_engine()
    out = ["# 声 A の抑揚・区切りの怪しい所 (機械で見た候補)", "",
           "句の区切りを ` / `、アクセントの山 (そこから下がる) を `'` で書く。読み (カナ) は全章ふりがなと違い 0。", "",
           "| 行 | 気になる所 | 句の区切り |", "|---|---|---|"]
    n = 0
    for ch in "01234567":
        for rid, who, text, _ in load(ch):
            raw = flow(text)
            for w, r in FIX_A.items():
                raw = re.sub(w, r, raw)
            spoken = normalize_speech(raw)
            why, phrases = [], []
            for part in sentences(spoken):
                q = vv._post("/audio_query", params={"text": part, "speaker": STYLE[who]}).json()  # noqa: SLF001
                aps = q["accent_phrases"]
                for i, ap in enumerate(aps):
                    kana = "".join(m["text"] for m in ap["moras"])
                    phrases.append(show(ap))
                    if len(ap["moras"]) == 1:
                        why.append(f"1 拍の句「{kana}」")
                    if i and any(kana.startswith(c) for c in COUNTERS) and re.search(r"[0-9０-９]|イチ|ニ$|サン|ヨン|ゴ$|ロク|ロッ|ナナ|ハチ|キュー|ジュー|ヒャク", "".join(m["text"] for m in aps[i - 1]["moras"])):
                        why.append(f"数と「{kana[:4]}」が別の句")
                    if sum(1 for m in ap["moras"] if re.match(r"[ァ-ヴー]", m["text"])) >= 8 and re.search(r"[ァ-ヴ]{4}", text):
                        why.append(f"長い名前「{kana}」(山 {ap['accent']} 拍目)")
            if why:
                n += 1
                out.append(f"| {rid} | {'・'.join(dict.fromkeys(why))} | {' / '.join(phrases)} |")
    out += ["", f"候補 {n} 行。"]
    (HERE / "accent-check.md").write_text("\n".join(out) + "\n", encoding="utf-8")
    print(f"候補 {n} 行", file=sys.stderr)


if __name__ == "__main__":
    main()

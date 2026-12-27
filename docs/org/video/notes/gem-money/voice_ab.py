"""声の聞き比べ (ブラック 12-27): 章 1 つを 2 通りの渡し方で VOICEVOX に読ませる。

A = 台詞の字を辞書 (normalize_speech) に通して渡す。読み (audio_query のカナ) を台本の「ふりがな」の欄と機械で照らし、
    違う所だけ FIX_A (この動画だけの言い換え、reading.py は触らない) で直してから声にする。
B = 「ふりがな」の欄のひらがなをそのまま渡す。

声の数値は story-endgame4/voice.py と同じ (速さ 1.25・句読点の間 0.5・前後の無音 0.05・「。」の後 0.25 秒・行の間 0.25 秒)。
行ごとの声は video/cache/voice/ に溜まる (同じ文・同じ数値は作り直さない)。章を 1 本につないだ wav は
video/cache/gem-money/ch<N>-A.wav・ch<N>-B.wav (聞き比べ用)、照らした結果は voice-ab-ch<N>.md。

使い方: video/.venv/Scripts/python.exe -I voice_ab.py [章の番号、既定 2] [--dry = 照らすだけで声は作らない] [--a = A だけ作る (全章、オーナー 12-27「A」)]
"""

from __future__ import annotations

import difflib
import hashlib
import io
import json
import re
import sys
import wave
from pathlib import Path

HERE = Path(__file__).parent
ROOT = HERE.parents[4]  # ExileDesk (HERE = docs/org/video/notes/gem-money)
OUT = ROOT / "video" / "cache" / "gem-money"
SPEED, PAUSE, EDGE, STOP, GAP = 1.25, 0.5, 0.05, 0.25, 0.25
STYLE = {"z": 3, "m": 2}  # ずんだもん 3・めたん 2 (ノーマル)
SPEAKER = {"z": "zundamon", "m": "metan"}

# A の直し: 台詞の字 → 読ませる字 (ふりがなと違って読まれた所だけ。全章の --dry の結果から足した、12-27)。
# 辞書 (normalize_speech) に通す前の台詞の字に当てる正規表現。この動画だけの言い換えで reading.py は触らない
FIX_A: dict[str, str] = {
    r"(?<![0-9])4 晩": "よばん",  # 3-4b ヨンバン と読まれた
    r"poe\.ninja": "ぽえにんじゃ",  # 4-2 ポオニンジャ と読まれた
    r"コラプト済": "コラプトずみ",  # 4-4 コラプトスミ
    r"(?<![0-9])8 回": "ハチ回",  # 5-3 ハッカイ と読まれた。ひらがなの「はちかい」は「は (助詞) / ちかい」に割れる (accent_check.py)
    r"当たる率": "あたるりつ",  # 5-17 トオタル
    r"得ね": "とくね",  # 6-19 エネ
    r"(?<![0-9])6 神": "ろっかみ",  # 6-20・6-29 ロクカミ
    r"夜ごと": "よるごと",  # 6-25 ヨゴト
    r"開ける": "ひらける",  # 7-7 アケル
    r"原石の分よ": "げんせきのぶんよ",  # 6-4a ワケ (12-28)
}

_ROW = {c: v for v, cs in {"ア": "アカガサザタダナハバパマヤャラワァヴ", "イ": "イキギシジチヂニヒビピミリィ", "ウ": "ウクグスズツヅヌフブプムユュルゥ",
        "エ": "エケゲセゼテデネヘベペメレェ", "オ": "オコゴソゾトドノホボポモヨョロヲォ"}.items() for c in cs}


def norm(k: str) -> str:
    """長音とオ・ウの揺れをそろえる (reading_check.py と同じ)"""
    out = ""
    for c in k.replace("ヲ", "オ"):
        v = _ROW.get(out[-1], "") if out else ""
        out += v if c == "ー" or (c == "イ" and v == "エ") or (c == "ウ" and v == "オ") else c
    return out


def kata(hira: str) -> str:
    """ふりがな → 比べるカナ (ひらがなをカタカナに、記号と空白を外す)"""
    s = "".join(chr(ord(c) + 0x60) if "ぁ" <= c <= "ゖ" else c for c in hira)
    return re.sub(r"[^ァ-ヴー]", "", s)


def flow(text: str) -> str:
    return text.replace("「", "").replace("」", "").replace("・", "")


def sentences(spoken: str) -> list[str]:
    parts = [p.strip() for p in re.findall(r"[^。]+。?", spoken)]
    return [p for p in parts if re.search(r"[^\s。、？！…・]", p)] or [spoken]


def load(ch: str) -> list[tuple[str, str, str, str]]:
    """台本の表 (| 2-1 | m | 台詞 | ふりがな | 絵 |) からその章の行を読む"""
    rows = []
    for line in (HERE / ("short-script.md" if ch == "9" else "script-all.md")).read_text(encoding="utf-8").splitlines():  # 9 = ショート (12-28)
        m = re.match(rf"^\| ({ch}-\d+[a-z]?) \| ([zm]) \| (.+?) \| (.+?) \| .*\|$", line)
        if m:
            rows.append(m.groups())
    return rows


def diff(want: str, got: str, loose: bool = True) -> str:
    """違う所だけを「期待 → 読み」で並べる (前後 2 字を添える)。loose = 助詞の は・へ (ふりがなは字のまま「は」「へ」、読みは ワ・エ) を同じと見る"""
    a, b = norm(want), norm(got)
    a, b = (s.replace("ヅ", "ズ").replace("ヂ", "ジ") for s in (a, b))  # 同じ音 (つづける = ツズケル と出る)
    if loose:
        a, b = (s.replace("ハ", "ワ").replace("ヘ", "エ") for s in (a, b))
    out = []
    for op, i1, i2, j1, j2 in difflib.SequenceMatcher(None, a, b, autojunk=False).get_opcodes():
        if op != "equal":
            out.append(f"{a[max(0, i1 - 2):i2 + 2]} → {b[max(0, j1 - 2):j2 + 2]}")
    return " / ".join(out)


def main() -> None:
    from poe2tube.audio.voicevox import CACHE_DIR, VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.reading import normalize_speech  # noqa: PLC0415

    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    ch, dry, only_a = (args[0] if args else "2"), "--dry" in sys.argv, "--a" in sys.argv
    vv = VoicevoxClient(speed=SPEED)
    vv.ensure_engine()
    post = vv._post  # noqa: SLF001

    def query(text: str, who: str) -> dict:
        return post("/audio_query", params={"text": text, "speaker": STYLE[who]}).json()

    def kana_of(text: str, who: str) -> str:
        return "".join(m["text"] for p in sentences(text) for ap in query(p, who)["accent_phrases"] for m in ap["moras"])

    def speak(text: str, who: str) -> Path:
        """文 (「。」まで) ごとに作って STOP 秒の無音でつなぐ (story-endgame4/voice.py と同じ作り)。速さは行全体で 1 回決める"""
        key = json.dumps([text, STYLE[who], SPEED, "flow", PAUSE, EDGE, STOP], ensure_ascii=False)
        path = CACHE_DIR / f"{SPEAKER[who]}_{hashlib.sha256(key.encode()).hexdigest()[:20]}.wav"
        if path.exists():
            return path
        CACHE_DIR.mkdir(parents=True, exist_ok=True)
        speed = vv.speed_for(query(text, who), text)
        frames, params = [], None
        for i, part in enumerate(sentences(text)):
            q = query(part, who)
            q["pauseLengthScale"], q["prePhonemeLength"], q["postPhonemeLength"], q["speedScale"] = PAUSE, EDGE, EDGE, speed
            with wave.open(io.BytesIO(post("/synthesis", params={"speaker": STYLE[who]}, json_body=q).content)) as w:
                params = w.getparams()
                if i:
                    frames.append(b"\0" * (int(w.getframerate() * STOP) * w.getsampwidth() * w.getnchannels()))
                frames.append(w.readframes(w.getnframes()))
        assert params is not None
        with wave.open(str(path), "wb") as o:
            o.setparams(params)
            o.writeframes(b"".join(frames))
        return path

    rows = load(ch)
    report = [f"# 声の聞き比べ 章 {ch} (A = 台詞の字 + 違う所だけ直す / B = ふりがなをそのまま)", "",
              f"{len(rows)} 行。A の読み (辞書を通した audio_query のカナ) を ふりがな と照らした。FIX_A = {json.dumps(FIX_A, ensure_ascii=False)}", "",
              "助詞の は・へ はふりがなでは字のまま (は・へ) なので、照らす時は ワ・エ と同じと見る。B の欄 = B の読みを A (直した後) の読みと字のまま比べた違い (B で読みが変わる所)。", "",
              "| 行 | A の読みとふりがなの違い (直す前) | 直した後 | B の読み (A と違う所) |", "|---|---|---|---|"]
    a_texts, b_texts, left = [], [], 0
    for rid, who, text, furi in rows:
        want = kata(furi)
        sp = normalize_speech(flow(text))
        before = diff(want, kana_of(sp, who))
        raw = flow(text)
        for w, r in FIX_A.items():
            raw = re.sub(w, r, raw)
        fixed = normalize_speech(raw)
        after = diff(want, kana_of(fixed, who)) if fixed != sp else before
        left += bool(after)
        bdiff = diff(kana_of(fixed, who), kana_of(flow(furi), who), loose=False)
        report.append(f"| {rid} | {before or '同じ'} | {after or '同じ'} | {bdiff or '同じ'} |")
        a_texts.append((who, fixed))
        b_texts.append((who, flow(furi)))
    report += ["", f"直した後も違う行: {left}"]
    (HERE / f"voice-ab-ch{ch}.md").write_text("\n".join(report) + "\n", encoding="utf-8")
    print(f"rows={len(rows)} left={left}", file=sys.stderr)
    if dry:
        return
    OUT.mkdir(parents=True, exist_ok=True)
    for tag, texts in (("A", a_texts),) if only_a else (("A", a_texts), ("B", b_texts)):
        frames, params = [], None
        for who, text in texts:
            with wave.open(str(speak(text, who))) as w:
                if params is not None and w.getframerate() != params.framerate:
                    raise SystemExit("声の作りの数値が行でそろっていない")
                params = params or w.getparams()
                if frames:
                    frames.append(b"\0" * (int(w.getframerate() * GAP) * w.getsampwidth() * w.getnchannels()))
                frames.append(w.readframes(w.getnframes()))
        assert params is not None
        dst = OUT / f"ch{ch}-{tag}.wav"
        with wave.open(str(dst), "wb") as o:
            o.setparams(params)
            o.writeframes(b"".join(frames))
        with wave.open(str(dst)) as w:
            print(f"{tag}: {dst} {w.getnframes() / w.getframerate():.1f} 秒", file=sys.stderr)


if __name__ == "__main__":
    main()

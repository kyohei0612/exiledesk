"""読みの確かめ (決まり 4): 全台詞を辞書 (normalize_speech) に通して VOICEVOX の audio_query に読ませ、
言葉ごとに期待のカナが全行で出るかを数える。結果は reading-check.md (表) と reading-kana.json (行ごとのカナ)。

使い方: video/.venv/Scripts/python.exe -I reading_check.py
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).parent
sys.path.insert(0, str(HERE))

# 言葉 → 期待のカナ (audio_query のモーラをつないだ物、カタカナ)。名前は公式日本語 (クライアント 1.0) のカタカナのまま
WORDS = {
    "オガム": "オガム", "エゾミアの民": "エゾミアノタミ", "永遠なる帝国": "エイエンナルテイコク", "伯爵": "ハクシャク",
    "部族": "ブゾク", "横暴": "オーボー", "生い立ち": "オイタチ", "吊るす": "ツルス", "罪人": "ザイニン", "台に": "ダイニ",
    "縄": "ナワ", "川岸": "カワギシ", "粉屋": "コナヤ", "野営地": "ヤエイチ", "鍛冶屋": "カジヤ", "手癖": "テクセ",
    "歌い手": "ウタイテ", "精霊": "セイレイ", "掲示板": "ケイジバン", "館": "ヤカタ", "魂の木": "タマシイノキ",
    "赤き谷": "アカキタニ", "ルーンの釘": "ルーンノクギ", "封印": "フーイン", "墓地": "ボチ", "喪失のラクラン": "ソーシツノラクラン",
    "種子": "シュシ", "「種」": "タネ", "穢れ": "ケガレ", "黄昏の教団": "タソガレノキョーダン", "狂狼": "キョーロー",
    "伯爵夫人": "ハクシャクフジン", "処刑人": "ショケーニン", "真夜中": "マヨナカ", "餌": "エサ", "檻": "オリ", "魔獣": "マジュウ",
    "期待外れ": "キタイハズレ", "概要欄": "ガイヨーラン", "初心者": "ショシンシャ", "準備中": "ジュンビチュウ", "中身": "ナカミ",
    "何者": "ナニモノ", "糸を引いて": "イトオヒイテ", "国じゅう": "クニジュウ", "一言": "ヒトコト", "正気": "ショーキ",
    "歪": "ユガ", "根を張る": "ネオハル", "正体": "ショータイ", "何百年": "ナンビャクネン", "生まれ": "ウマレ",
    "職": "ショク", "掘ら": "ホラ", "怪物": "カイブツ", "隠れ家": "カクレガ", "化け物": "バケモノ", "息を引き取": "イキオヒキト",
    "ジオノール": "ジオノール", "グレルウッド": "グレルウッド", "クリアフェル": "クリアフェル", "ブラノック": "ブラノック",
    "レンリー": "レンリー", "ウーナ": "ウーナ", "フィン": "フィン", "アグナー": "アグナー", "レイティス": "レイティス",
    "オリアナ": "オリアナ", "ヴァスティリ": "ヴァスティリ", "サミュエル": "サミュエル", "エグザイルデスク": "エグザイルデスク",
    "アクト 1": "アクトイチ", "森の民": "モリノタミ", "どんな人": "ドンナヒト", "ケルト": "ケルト", "ローマ帝国": "ローマテイコク", "フードをかぶった者": "フードオカブッタモノ",
    # ショート (short-script.md) で新しく出る言葉
    "奥さん": "オクサン", "騙され": "ダマサレ", "1 分": "イップン", "縛られ": "シバラレ", "東の砂漠": "ヒガシノサバク",
    "追い詰め": "オイツメ", "よこせ": "ヨコセ", "捨てられ": "ステラレ", "旅立": "タビダ", "解説": "カイセツ", "闇の力": "ヤミノチカラ",
}


_ROW = {c: v for v, cs in {"ア": "アカガサザタダナハバパマヤャラワァヴ", "イ": "イキギシジチヂニヒビピミリィ", "ウ": "ウクグスズツヅヌフブプムユュルゥ",
        "エ": "エケゲセゼテデネヘベペメレェ", "オ": "オコゴソゾトドノホボポモヨョロヲォ"}.items() for c in cs}


def norm(k: str) -> str:
    """のばす音の書き方をそろえる (ー → 前の字の母音、エイ → エエ、オウ → オオ、ヲ → オ)。音が同じ物を違いと数えない。"""
    out = ""
    for c in k.replace("ヲ", "オ"):
        v = _ROW.get(out[-1], "") if out else ""
        out += v if c == "ー" or (c == "イ" and v == "エ") or (c == "ウ" and v == "オ") else c
    return out


def stretch(k: str) -> str:
    """ー だけを前の字の母音に (ウーナ → ウウナ)。"""
    out = ""
    for c in k:
        out += _ROW.get(out[-1], "") if c == "ー" and out else c
    return out


def kana(q: dict) -> str:
    out = []
    for ap in q["accent_phrases"]:
        out += [m["text"] for m in ap["moras"]]
    return "".join(out)


def main() -> None:
    import os  # noqa: PLC0415

    short = "--short" in sys.argv  # ショート (slides_short.py) → reading-check-short.md・reading-kana-short.json
    if short:
        os.environ["V683_SHORT"] = "1"
    tail = "-short" if short else ""
    from build_all import load  # noqa: PLC0415
    from poe2tube.audio.voicevox import VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.reading import normalize_speech  # noqa: PLC0415

    vv = VoicevoxClient()
    vv.ensure_engine()
    rows = []
    for s in load():
        for i, (who, text, _) in enumerate(s.lines):
            sp = normalize_speech(text)
            q = vv._post("/audio_query", params={"text": sp, "speaker": 3 if who == "z" else 2}).json()  # noqa: SLF001
            rows.append({"id": s.id, "n": i + 1, "text": text, "spoken": sp, "kana": kana(q)})
    (HERE / f"reading-kana{tail}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    bad, ok = [], []
    for w, want in WORDS.items():
        hits = [r for r in rows if w in r["text"]]
        if not hits:
            continue
        miss = [r for r in hits if want not in r["kana"] and stretch(want) not in r["kana"] and norm(want) not in norm(r["kana"])]
        alone = kana(vv._post("/audio_query", params={"text": normalize_speech(w), "speaker": 2}).json())  # noqa: SLF001
        (bad if miss else ok).append((w, want, alone, len(hits), miss))
    lines = [f"# 読みの確かめ表 — ストーリー解説 アクト 1{' のショート' if short else ''} (VOICEVOX に読ませたカナ)", "",
             f"全 {len(rows)} 行を辞書 (normalize_speech) に通して audio_query に読ませた。言葉 {len(bad) + len(ok)} 語、"
             f"期待のカナと違う行がある語 {len(bad)}。", "", "## 期待と違う物", "", "| 言葉 | 期待 | 単独の読み | 出る行 | 違う行 (その行のカナ) |", "|---|---|---|---|---|"]
    for w, want, alone, n, miss in bad:
        lines.append(f"| {w} | {want} | {alone} | {n} | " + "<br>".join(f"{r['id']} の {r['n']}: {r['kana']}" for r in miss[:3]) + " |")
    lines += ["", "## 期待どおり (全行で同じ読み)", "", "| 言葉 | 読み | 出る行 |", "|---|---|---|"]
    lines += [f"| {w} | {want} | {n} |" for w, want, _, n, _ in ok]
    (HERE / f"reading-check{tail}.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"bad={len(bad)} ok={len(ok)}", file=sys.stderr)


if __name__ == "__main__":
    main()

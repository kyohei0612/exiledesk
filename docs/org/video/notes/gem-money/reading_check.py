"""読みの確かめ (決まり 4): script-all.md の全台詞を辞書 (normalize_speech) に通して VOICEVOX の audio_query に読ませ、
言葉ごとに期待のカナが全行で出るかを数える。声 (wav) は作らない。結果は reading-check.md (表) と reading-kana.json (行ごとのカナ)。
形は notes/story-endgame4/reading_check.py に合わせた (台詞は slides でなく台本の表から読む)。

使い方: video/.venv/Scripts/python.exe -I reading_check.py
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).parent

# 言葉 → 期待のカナ (audio_query のモーラをつないだ物)。名前はジンのデータ (currency-hover-ja.json) の公式日本語。仮 = オーナーに聞く物
WORDS = {
    "原石": "ゲンセキ", "宝石細工師": "ホウセキサイクシ", "宝飾職人": "ホウショクショクニン", "(完全)": "カンゼン",
    "ヴァールオーブ": "バアルオオブ", "コラプト": "コラプト", "結晶": "ケッショウ", "品質": "ヒンシツ", "ソケット": "ソケット",
    "23%": "ニジュウサンパーセント", "20%": "ニジュッパーセント", "推定": "スイテイ", "天秤": "テンビン", "コネる": "コネル", "コネて": "コネテ",
    "ExileDesk": "エグザイルデスク", "50 神": "ゴジュウカミ", "40 神": "ヨンジュウカミ", "18 神": "ジュウハチカミ",  # 神の読みは仮 (かみ / しん)。ヴァはバと読む (決まり、オーナー 12-17「ヴァ」は入れない)
    "種": "タネ", "一晩": "ヒトバン", "1 晩": "ヒトバン", "20 回": "ニジュッカイ", "10 晩": "ジュウバン", "5 晩": "ゴバン",
    "+1": "プラスイチ", "レベル 21": "レベルニジュウイチ", "レベル 20": "レベルニジュウ", "(レベル20)": "レベルニジュウ",
    "完成品": "カンセイヒン", "鬼バナナ": "オニバナナ", "琥珀": "コハク", "境目": "サカイメ", "概要欄": "ガイヨウラン",
    "収支": "シュウシ", "赤字": "アカジ", "黒字": "クロジ", "売値": "ウリネ", "元手": "モトデ", "内訳": "ウチワケ",
    "見本の値": "ミホンノネ", "外れ": "ハズレ", "当たり": "アタリ", "初心者": "ショシンシャ", "自作": "ジサク",
    "予測": "ヨソク", "poe.ninja": "ポーニンジャ", "55 回": "ゴジュウゴカイ", "220 個": "ニヒャクニジュッコ", "54 神": "ゴジュウヨンカミ", "28 神": "ニジュウハチカミ", "21 神": "ニジュウイチカミ", "3 神": "サンカミ", "2〜3 晩": "ニカラサンバン", "原石代": "ゲンセキダイ", "上振れ": "ウワブレ", "出品": "シュッピン", "売上": "ウリアゲ", "大当たり": "オオアタリ", "見どころ": "ミドコロ", "一番": "イチバン", "ファーム": "ファーム", "3 神くらい": "サンカミクライ", "アストラメンティス": "アストラメンティス", "不在のアミュレット": "フザイノアミュレット", "能力値": "ノウリョクチ", "筋力": "キンリョク", "器用さ": "キヨウサ", "知性": "チセイ", "二重コラプト": "ニジュウコラプト", "1 高貴": "イチコウキ", "3 カオス": "サンカオス", "スタッシュ": "スタッシュ", "履歴": "リレキ", "失敗品": "シッパイヒン", "見込み": "ミコミ", "序盤": "ジョバン", "コネ始めどき": "コネハジメドキ", "付け替え": "ツケカエ", "17 個": "ジュウナナコ", "4 分の 1": "ヨンブンノイチ", "装備": "ソウビ", "更新": "コウシン", "成功品": "セイコウヒン", "素材代": "ソザイダイ", "割る": "ワル", "割ら": "ワラ", "割り": "ワリ",
}
_ROW = {c: v for v, cs in {"ア": "アカガサザタダナハバパマヤャラワァヴ", "イ": "イキギシジチヂニヒビピミリィ", "ウ": "ウクグスズツヅヌフブプムユュルゥ",
        "エ": "エケゲセゼテデネヘベペメレェ", "オ": "オコゴソゾトドノホボポモヨョロヲォ"}.items() for c in cs}


def norm(k: str) -> str:
    """長音とオ・ウの揺れをそろえて比べる (story-endgame4 と同じ)"""
    out = ""
    for c in k.replace("ヲ", "オ"):
        v = _ROW.get(out[-1], "") if out else ""
        out += v if c == "ー" or (c == "イ" and v == "エ") or (c == "ウ" and v == "オ") else c
    return out


def flow(text: str) -> str:
    """声に渡す文から「」と「・」を外す (story-act3/voice.py と同じ)"""
    return text.replace("「", "").replace("」", "").replace("・", "")


def sentences(spoken: str) -> list[str]:
    parts = [p.strip() for p in re.findall(r"[^。]+。?", spoken)]
    return [p for p in parts if re.search(r"[^\s。、？！…・]", p)] or [spoken]


def kana(q: dict) -> str:
    return "".join(m["text"] for ap in q["accent_phrases"] for m in ap["moras"])


def load() -> list[tuple[str, str, str]]:
    """台本の表の行 (| 0-1 | z | 台詞 | 絵 |) を読む"""
    rows = []
    for line in (HERE / "script-all.md").read_text(encoding="utf-8").splitlines():
        m = re.match(r"^\| (\d-\d+) \| ([zm]) \| (.+?) \| .*\|$", line)
        if m:
            rows.append((m.group(1), m.group(2), m.group(3)))
    return rows


def main() -> None:
    from poe2tube.audio.voicevox import VoicevoxClient  # noqa: PLC0415
    from poe2tube.script.reading import normalize_speech  # noqa: PLC0415

    vv = VoicevoxClient()
    vv.ensure_engine()
    q = lambda t, who="m": kana(vv._post("/audio_query", params={"text": t, "speaker": 3 if who == "z" else 2}).json())  # noqa: E731, SLF001
    rows = []
    for rid, who, text in load():
        sp = normalize_speech(flow(text))
        rows.append({"id": rid, "who": who, "text": text, "spoken": sp, "kana": "".join(q(p, who) for p in sentences(sp))})
    (HERE / "reading-kana.json").write_text(json.dumps(rows, ensure_ascii=False, indent=1), encoding="utf-8")
    bad, ok = [], []
    for w, want in WORDS.items():
        hits = [r for r in rows if w in r["text"]]
        if not hits:
            continue
        miss = [r for r in hits if want not in r["kana"] and norm(want) not in norm(r["kana"])]
        alone = q(normalize_speech(w))
        (bad if miss else ok).append((w, want, alone, len(hits), miss))
    # 辞書に無い漢字の言葉と記号 = 表に無い漢字の並び・記号の今の読み (決まり 4 の 2 つ目の表)
    known = "".join(WORDS)
    other = sorted({t for r in rows for t in re.findall(r"[一-龥々]{2,}|[+%()（）/]", r["text"]) if t not in known})
    lines = ["# 読みの確かめ表 — 寝る前にコネるだけの簡単クラフト入門編 (VOICEVOX に読ませたカナ)", "",
             f"script-all.md の全 {len(rows)} 行を辞書 (normalize_speech) に通して audio_query に読ませた (声の wav は作っていない)。"
             f"言葉 {len(bad) + len(ok)} 語、期待のカナと違う行がある語 {len(bad)}。神の読み (かみ / しん) は仮の期待。", "",
             "## 期待と違う物 (直す案はブラックへ)", "", "| 言葉 | 期待 | 単独の読み | 出る行 | 違う行 (その行のカナ) |", "|---|---|---|---|---|"]
    lines += [f"| {w} | {want} | {alone} | {n} | " + "<br>".join(f"{r['id']}: {r['kana']}" for r in miss[:3]) + " |" for w, want, alone, n, miss in bad]
    lines += ["", "## 期待どおり (全行で同じ読み)", "", "| 言葉 | 読み | 出る行 |", "|---|---|---|"]
    lines += [f"| {w} | {want} | {n} |" for w, want, _, n, _ in ok]
    lines += ["", "## 表に無い漢字の言葉と記号 (今の読み)", "", "| 言葉 | 今の読み |", "|---|---|"]
    lines += [f"| {t} | {q(normalize_speech(t))} |" for t in other]
    lines += ["", "## 行ごとのカナ", "", "| 行 | カナ |", "|---|---|"]
    lines += [f"| {r['id']} | {r['kana']} |" for r in rows]
    (HERE / "reading-check.md").write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"rows={len(rows)} bad={len(bad)} ok={len(ok)} other={len(other)}", file=sys.stderr)


if __name__ == "__main__":
    main()

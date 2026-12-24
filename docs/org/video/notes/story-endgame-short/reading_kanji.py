"""読みが割れやすい字の機械の照らし (オーナー 12-20「民はもっとありそう」「機械チェックで」)。

reading_check.py が書いた reading-kana.json・reading-kana-short.json を読む。台本の元の文 (text) を形態素の辞書
(fugashi + unidic-lite) で切り、その字 1 字だけの言葉 (例「民」「心」) ごとに、VOICEVOX が実際に読んだかなを
reading_diff.py と同じ並べ方で取り出す。RULES の決めた読みと違えば ×。熟語 (国民・信仰心・救世主など) は
1 語の読みが決まっているので見ない (reading_check.py の WORDS で数える)。

回し方 (reading_check.py の後、ふだんの python で):
  python docs/org/video/notes/story-endgame-short/reading_kanji.py
結果は reading-kanji.md。× が 1 つでもあれば終わりの番号が 1。
次のアクトでは、このファイルを写して RULES に新しく直した字を足す。
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from difflib import SequenceMatcher  # noqa: E402

from reading_diff import loose, norm, tokens  # noqa: E402

# 字 → [(前後の文の正規表現 (None = どこでも), よい読み)]。上から見て、最初に当たった物で決める。
# よい読みはカタカナ (長音は オウ / オオ どちらでも可)。今までに直した字 (アクト 1〜6) を入れる。
RULES: dict[str, list[tuple[str | None, set[str]]]] = {
    "民": [(None, {"タミ"})],
    "心": [(r"信仰心", {"シン"}), (None, {"ココロ"})],
    "我": [(None, {"ワレ"})],
    "長": [(None, {"チョウ", "オサ"})],
    "頭": [(None, {"アタマ", "カシラ"})],
    "道": [(None, {"ミチ"})],
    "行っ": [(r"(を|も)行っ", {"オコナッ"}), (None, {"イッ"})],
    "其方": [(None, {"ソナタ"})],
    "塵": [(None, {"チリ"})],
    "断っ": [(r"(流れ|供給)を断っ", {"タッ"}), (None, {"コトワッ", "タッ"})],
    "時々": [(None, {"トキドキ"})],
    "否": [(None, {"イナ"})],
    "奴": [(None, {"ヤツ"})],
    "右腕": [(None, {"ミギウデ"})],
    "邪魔者": [(None, {"ジャマモノ"})],
    "今時": [(r"今時の外", {"イマトキ"}), (None, {"イマドキ"})],
    # エンドゲーム (12-21) で直した字
    "栄え": [(None, {"サカエ"})],
    "口": [(None, {"クチ"})],
    "解る": [(None, {"ワカル"})],
    "棺": [(None, {"ヒツギ"})],
    "胚": [(None, {"ハイ"})],
    "砦": [(None, {"トリデ"})],
    "君": [(None, {"キミ"})],
    "章": [(r"この章は", {"ショウ", "ショウハ"}), (None, {"ショウ"})],  # 「は」はかなにした分が照らしでくっつく
    "所": [(r"(場|避難|住|台)所", {"ショ", "ジョ", "ドコロ"}), (None, {"トコロ"})],
    "主": [(r"救世主", {"シュ"}), (None, {"ヌシ", "アルジ"})],
    "者": [(r"者共", {"モノ", "モノド"}), (r"(失われ|見捨てられ|堕ちたる)し?者", {"モノ"}), (None, {"モノ", "シャ"})],
}


def voice_of(text: str, kana: str):
    """元の文を言葉に切り、言葉ごとに VOICEVOX が読んだかなを返す [(表記, 位置, VOICEVOX のかな)]。
    辞書の読みと VOICEVOX のかなを並べ、言葉の両端が「同じ」の所に当たればそこで切る。
    違う所にかかる時は、前後の「同じ」の所まで広げて取る (ミン / タミ の「ミ」だけを取らないため)。"""
    toks = tokens(text)
    d, spans = "", []
    for surf, rd, pos in toks:
        a = len(d)
        d += rd or ""
        spans.append((a, len(d)))
    v = norm(kana)
    eq = [(i1, i2, j1) for tag, i1, i2, j1, j2 in SequenceMatcher(None, d, v, autojunk=False).get_opcodes() if tag == "equal"]

    def at(x: int, left: bool) -> int:
        for i1, i2, j1 in eq:  # x が「同じ」の中 (端を含む) なら、そのまま写す
            if i1 < x < i2:  # 端ちょうどは写さない (端の外に足された字を取りこぼすため)
                return j1 + (x - i1)
        if left:  # 左の端: x より前の「同じ」の終わり
            ends = [j1 + (i2 - i1) for i1, i2, j1 in eq if i2 <= x]
            return max(ends) if ends else 0
        starts = [j1 for i1, i2, j1 in eq if i1 >= x]
        return min(starts) if starts else len(v)

    out, pos = [], 0
    for k, ((surf, rd, _), (a, b)) in enumerate(zip(toks, spans)):
        i = text.find(surf, pos)
        if i >= 0:
            pos = i + len(surf)
        if surf in RULES:
            vv = v[at(a, True):at(b, False)]
            for nxt in toks[k + 1:]:  # 後ろに辞書の読みの無い名前 (マラケスなど) が続けば、その分を外す
                if nxt[1] is not None:
                    break
                tail = norm(nxt[0])
                if tail and vv.endswith(tail):
                    vv = vv[: -len(tail)]
            for prv in reversed(toks[:k]):  # 前に辞書の読みの無い名前 (テクロドなど) があれば、その分を外す (エンドゲーム 12-21)
                if prv[1] is not None:
                    break
                head = norm(prv[0])
                if head and vv.startswith(head):
                    vv = vv[len(head):]
            out.append((surf, i, vv))
    return out


def check(rows: list[dict], where: str):
    out = []
    for r in rows:
        text = r["text"]
        for surf, i, vv in voice_of(text, r["kana"]):
            ctx = text[max(0, i - 8): i + len(surf) + 8] if i >= 0 else text[:20]
            for pat, ok in RULES[surf]:
                if pat is None or re.search(pat, ctx):
                    good = loose(norm(vv)) in {loose(norm(x)) for x in ok}
                    out.append((surf, where, r["id"], r["n"], ctx, vv, "・".join(sorted(ok)), good))
                    break
    return out


def main() -> int:
    res = []
    for name, where in [("reading-kana.json", "本編"), ("reading-kana-short.json", "ショート")]:
        p = HERE / name
        if p.exists():
            res += check(json.loads(p.read_text(encoding="utf-8")), where)
    bad = [x for x in res if not x[7]]
    L = [f"# 読みが割れやすい字の照らし ({HERE.name})", "",
         f"reading_kanji.py が書いた。× {len(bad)} ・ ○ {len(res) - len(bad)} (全 {len(res)} か所)", "",
         "| 字 | 何か所 | × |", "|---|---|---|"]
    for ch in RULES:
        xs = [x for x in res if x[0] == ch]
        if xs:
            L.append(f"| {ch} | {len(xs)} | {sum(not x[7] for x in xs)} |")
    L += ["", "| | 字 | どこ | 行 | 前後 | VOICEVOX | 決めた読み |", "|---|---|---|---|---|---|---|"]
    for ch, where, rid, n, ctx, vv, ok, good in sorted(res, key=lambda x: (x[7], x[0])):
        L.append(f"| {'○' if good else '×'} | {ch} | {where} {rid} | {n} | …{ctx}… | {vv} | {ok} |")
    (HERE / "reading-kanji.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"× {len(bad)} ○ {len(res) - len(bad)}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

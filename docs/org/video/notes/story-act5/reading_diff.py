"""読みの全行の照らし (オーナー 12-19「日本語の読みチェックも機械的に探して」)。

reading_check.py が書いた reading-kana.json・reading-kana-short.json (声に渡した文 spoken と、VOICEVOX の
audio_query のカナ kana) を読み、spoken を形態素の辞書 (fugashi + unidic-lite の発音 pron) に通して、
言葉ごとに 2 つの読みを並べる。違う所を全部 reading-diff.md に出す。

回し方 (fugashi と unidic-lite は video の venv に入れていないので、ふだんの python で。-I を付けると user site が読めない):
  python docs/org/video/notes/story-act5/reading_diff.py
"""
from __future__ import annotations

import json
import re
import sys
from collections import defaultdict
from difflib import SequenceMatcher
from pathlib import Path

import fugashi

HERE = Path(__file__).resolve().parent
TAG = fugashi.Tagger()

# 読みが 2 つ以上ある言葉 (違いが無くても、出る所を全部並べて目で見る)
WATCH = ["方", "行っ", "行か", "行き", "人気", "上手", "下手", "最中", "今日", "明日", "昨日", "一日", "大人", "生物", "一人", "二人",
         "何", "後", "前", "上", "下", "中", "間", "分", "見", "入っ", "開い", "止め", "辛", "家", "国", "主", "力", "風", "空", "気",
         "体", "物", "者", "所", "時", "日", "月", "年", "人", "子", "身", "手", "目", "口", "頭", "心", "神", "様", "王", "門", "都"]

HIRA = {chr(c): chr(c + 0x60) for c in range(0x3041, 0x3097)}
VOW = {}
for row, v in [("アカサタナハマヤラワガザダバパァャヮ", "ア"), ("イキシチニヒミリギジヂビピィ", "イ"), ("ウクスツヌフムユルグズヅブプゥュヴ", "ウ"),
               ("エケセテネヘメレゲゼデベペェ", "エ"), ("オコソトノホモヨロヲゴゾドボポォョ", "オ")]:
    for ch in row:
        VOW[ch] = v


def norm(s: str) -> str:
    """カタカナにそろえ、長音 ー を前の母音に、ヅ→ズ・ヂ→ジ・ヲ→オ。カナ以外は捨てる。"""
    s = "".join(HIRA.get(c, c) for c in s)
    out = []
    for c in s:
        if c == "ー":
            if out:
                out.append(VOW.get(out[-1], ""))
            continue
        c = {"ヅ": "ズ", "ヂ": "ジ", "ヲ": "オ"}.get(c, c)
        if "ァ" <= c <= "ヺ":
            out.append(c)
    return "".join(out)


def loose(s: str) -> str:
    """長音の書き方の差 (オウ / オオ・エイ / エエ) を見ない形。"""
    return re.sub(r"(?<=[オコソトノホモヨロゴゾドボポョ])ウ", "オ", re.sub(r"(?<=[エケセテネヘメレゲゼデベペ])イ", "エ", s))


KANJI = re.compile(r"[一-龥々〆ヵヶ]")
ODD = re.compile(r"[0-9０-９A-Za-zＡ-Ｚａ-ｚ%％+＋/／&＆~〜・→]")


def tokens(text: str):
    """(表記, 辞書の読み (norm 済み、無ければ None), 品詞)。"""
    out = []
    for w in TAG(text):
        pron = w.feature.pron if w.feature.pron not in (None, "*") else None
        out.append((w.surface, norm(pron) if pron else None, w.feature.pos1))
    return out


def compare(row: dict):
    """1 行 → [(表記, 辞書, VOICEVOX, 種類)]。種類 = diff (違う) / watch (2 つ読みの言葉) / odd (数字・英字・記号)。"""
    toks = tokens(row["spoken"])
    d, spans = "", []
    for surf, rd, pos in toks:
        a = len(d)
        d += rd or ""
        spans.append((a, len(d)))
    v = norm(row["kana"])
    sm = SequenceMatcher(None, d, v, autojunk=False)
    ops = sm.get_opcodes()

    def vseg(a: int, b: int) -> str:
        """辞書側 [a, b) に当たる VOICEVOX 側の字。"""
        lo = hi = None
        for tag, i1, i2, j1, j2 in ops:
            if tag == "equal":
                if i1 <= a < i2:
                    lo = j1 + (a - i1)
                if i1 < b <= i2:
                    hi = j1 + (b - i1)
            else:
                if i1 <= a <= i2 and lo is None and (a < i2 or i1 == i2):
                    lo = j1
                if i1 <= b <= i2 and (b > i1 or i1 == i2):
                    hi = j2
        if lo is None or hi is None:
            return "?"
        return v[lo:hi]

    out = []
    bad = set()
    for tag, i1, i2, j1, j2 in ops:
        if tag == "equal":
            continue
        for k, (a, b) in enumerate(spans):
            if (a < i2 and b > i1) or (i1 == i2 and (a <= i1 <= b) and (toks[k][1] is None or a < i1 < b or i1 == b)):
                bad.add(k)
    for k, (surf, rd, pos) in enumerate(toks):
        a, b = spans[k]
        if rd is None and not ODD.search(surf) and not KANJI.search(surf):
            continue
        vs = vseg(a, b) if rd else None
        if rd is None:  # 辞書に読みが無い (数字・英字など): 前後の言葉の間の VOICEVOX の字
            pa = spans[k - 1][1] if k else 0
            vs = vseg(pa, pa) if False else None
        kind = None
        if k in bad and rd is not None and vs is not None and loose(vs) != loose(rd):
            kind = "diff"
        elif ODD.search(surf):
            kind = "odd"
        elif any(surf.startswith(w) for w in WATCH) and KANJI.search(surf):
            kind = "watch"
        if kind:
            out.append((surf, rd or "", vs if vs is not None else "", kind))
    # 数字・英字: 前後で挟んだ VOICEVOX の字を出す
    fixed = []
    for surf, rd, vs, kind in out:
        fixed.append((surf, rd, vs, kind))
    return fixed, d, v


RESULT = """## 見た結果 (12-19 動画編集長、表を 1 行ずつ目で見た)

**直した: 6 つ** (video/src/poe2tube/script/reading.py の _GAME。直した後に回し直して、下の表から消えた)
- この都市 → 「このみやこ市」(ミヤコシ) になっていた。前からある「の都 → のみやこ」が先に効いていた → その前に「の都市 → のとし」
- 右腕 → ウワン → 「みぎうで」
- 否 (シンの「否。だが……」) → ヒ → 「否。→ いな。」「否！→ いな！」
- 奴 (「奴とここにいる奴の獅子」) → ヤッコ → 「奴と・奴の → やつと・やつの」
- 民 (「囲まれた民のリーダー」) → ミン → 「まれた民 → まれたたみ」
- 邪魔者 → ジャマシャ → 「じゃまもの」
- (読み違いではないが新しく足した言葉) PoE1 → 「ポエワン」(PoE2 = ポエツーに合わせる)

**残した: 下の 1 の表の残り (どれも VOICEVOX の方が正しいか、照らしの作りで出た物)**
- 形態素の辞書の読みが違う (VOICEVOX が正しい): 私 (ワタクシ / ワタシ)・お兄さん (アニ / ニイ)・お母さん (ハハ / カア)・言う・いう (ユウ / イウ は表記の差)・何があった (ナン / ナニ)・兄上・母上 (ジョウ / ウエ)・一本 (イチ / イッ)・救世主って・救世主に (ツカサドッ・オモニ / シュッ・シュニ)・裏切り者 (シャ / モノ)・四つ (ヨン / ヨッ)・屋敷の主 (ヌシ / アルジ、どちらも可)・正しき (マサシキ / タダシキ)・一回り (イチ / ヒト)・何人 (ナンピト / ナンニン)・1 分 (イップン)
- 救世主の槌 (ツチ / ズチ): 前の照らし (reading_check.py) で「ノズチ」と決めた物のまま
- 照らしの作りで出た物: 辞書に無いカタカナの名前 (ルメリウス・エルウィニアン・オリアス・マコル・セドラス・カルイ・マラケス・ドリヤニ・ハイテンプラー・ドミナス) と数字 (アクト 1〜6) は辞書の読みが無いので、VOICEVOX の読みが前の言葉にくっついて「違う」と出る。VOICEVOX の読みは名前どおり・数字はイチ〜ロクで正しい
- 「はい → ワイ」は「シンは否。」の「は」と「い (な)」が切れた所の作りの物で、読みは正しい
- 2 の表 (2 つ読みの字) と 3 の表 (数字・英字) は 1 行ずつ見て、読み違いは無かった。「教団の頭 (アタマ)」はカシラでもよいが、意味は通じるので残した
"""


def around(row: dict, surf: str) -> str:
    i = row["spoken"].find(surf)
    return row["spoken"][max(0, i - 8): i + len(surf) + 8] if i >= 0 else row["spoken"][:20]


def main() -> None:
    rows = []
    for f, tag in (("reading-kana.json", "本編"), ("reading-kana-short.json", "ショート")):
        for r in json.loads((HERE / f).read_text(encoding="utf-8")):
            r["where"] = f"{tag} {r['id']} の {r['n']}"
            rows.append(r)
    diff, watch, odd = defaultdict(list), defaultdict(list), defaultdict(list)
    for r in rows:
        items, d, v = compare(r)
        for surf, rd, vs, kind in items:
            if kind == "odd":
                # 数字・英字は行ごとに全体のカナを添える
                odd[surf].append((r, rd, v))
            else:
                (diff if kind == "diff" else watch)[(surf, rd, vs)].append(r)
    L = ["# 読みの全行の照らし (story-act5)", "", RESULT, "",
         f"本編とショートの全 {len(rows)} 行。声に渡した文 (辞書 reading.py を通した後) を形態素の辞書 (fugashi + unidic-lite の発音) に通し、"
         "VOICEVOX の audio_query のカナと言葉ごとに並べた。長音の書き方の差 (キョウ / キョオ) とヅ/ズ・ヲ/オは同じと見る。", "",
         "回し方: `python docs/org/video/notes/story-act5/reading_diff.py` (reading_check.py の後、ふだんの python で)", "",
         "## 1. 違う物 (辞書の読み ≠ VOICEVOX)", "",
         "| 言葉 | 辞書 | VOICEVOX | 回数 | 出る所 (前後) |", "|---|---|---|---|---|"]
    for (surf, rd, vs), rs in sorted(diff.items(), key=lambda x: -len(x[1])):
        L.append(f"| {surf} | {rd} | {vs} | {len(rs)} | " + "<br>".join(f"{r['where']}: …{around(r, surf)}…" for r in rs[:3]) + " |")
    L += ["", "## 2. 読みが 2 つ以上ある字の入った言葉 (辞書と VOICEVOX は同じ。読みの組ごと)", "",
          "| 言葉 | 読み | 回数 | 出る所の例 |", "|---|---|---|---|"]
    for (surf, rd, vs), rs in sorted(watch.items(), key=lambda x: (x[0][0], -len(x[1]))):
        L.append(f"| {surf} | {vs} | {len(rs)} | {rs[0]['where']}: …{around(rs[0], surf)}… |")
    L += ["", "## 3. 数字・英字・記号の入った言葉 (辞書に読みが無い物は行の全体のカナを見る)", "",
          "| 言葉 | 回数 | 出る所と行のカナ |", "|---|---|---|"]
    for surf, rs in sorted(odd.items(), key=lambda x: -len(x[1])):
        L.append(f"| {surf} | {len(rs)} | " + "<br>".join(f"{r['where']}: …{around(r, surf)}… → {v[:60]}" for r, rd, v in rs[:2]) + " |")
    (HERE / "reading-diff.md").write_text("\n".join(L) + "\n", encoding="utf-8")
    print(f"行 {len(rows)} 違う {len(diff)} 組 ({sum(len(x) for x in diff.values())} か所) 2 つ読み {len(watch)} 組 数字英字 {len(odd)} 語", file=sys.stderr)


if __name__ == "__main__":
    main()

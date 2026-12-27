"""1 つの言葉が 2 つ以上のアクセント句に割れる所を、句をつないで直す (ブラック 12-28「after の直し方を全部に」)。

accent_join.py の試し (1-6・1-6b・6-22、オーナー 12-28 OK) を全行に広げた物。voice.py が文 (「。」まで) ごとの
audio_query の accent_phrases に fix() を当て、変わったら /mora_data で高さと長さを付け直してから声にする。
読みのカナは変わらない (句の区切りと山だけ)。

つなぐ物 (全 131 行の句の一覧から拾った。12-28):
- 手で決めた並び (MANUAL): 試しの 3 行の山はオーナーが聞いた形のまま。ほかに アストラメンティス・「と / いう」・「(完全) で」。
- 数の割れ (自動): 「ニジュウ / サンパアセント」「ゴジュウ / ゴコ」「ヨンテン / ナナカミ」のように、
  前の句が 十・百・点 で終わり (間 (、) 無し)、次の句が数のカナで始まる → 1 つに。
  「ヨン / カミクライ」のように数だけの句の後に「カミ」が続く → 1 つに。
  山は後ろの句の山の位置をそのまま後ろへずらす (ニジュウサンパ'アセント・ゴジュウゴ'コ)。
"""

from __future__ import annotations

import copy

# (句のカナの並び, つないだ句の山の位置。None = 前の句の山のまま)
MANUAL: list[tuple[list[str], int | None]] = [
    (["オヨソジュウ", "ナナカミ"], 5),  # 1-6 およそじゅうな'なかみ (試しの形)
    (["サンジュウ", "ヨン", "カミクライ"], 6),  # 1-6b さんじゅうよ'んかみくらい (試しの形)
    (["スタッ", "シュニ"], 2),  # 6-22 スタ'ッシュに (試しの形)
    (["アストラメンティ", "スネ"], None),  # 6-8 アストラメンティス・ね
    (["ゴオテン", "ナナ", "カミクライ"], 5),  # 5-24 ごおてんな'なかみくらい (5.7 神くらい)
]
NUM_END = ("ジュウ", "ヒャク", "テン")
NUM_HEAD = ("イチ", "イッ", "ニ", "サン", "ヨン", "ゴ", "ロク", "ロッ", "ナナ", "ハチ", "ハッ", "キュウ", "レエ", "ゼロ")
NUM_ONLY = {"イチ", "ニ", "サン", "ヨン", "ゴ", "ロク", "ナナ", "ハチ", "キュウ", "ジュウ", "ニジュウ", "サンジュウ", "ヨンジュウ", "ゴジュウ"}


def kana(ap: dict) -> str:
    return "".join(m["text"] for m in ap["moras"])


def _merge(aps: list[dict], i: int, n: int, accent: int | None) -> list[dict]:
    parts = aps[i:i + n]
    m = copy.deepcopy(parts[0])
    m["moras"] = [x for a in parts for x in a["moras"]]
    if accent is None:
        accent = parts[0]["accent"]
    m["accent"] = max(1, min(accent, len(m["moras"])))
    m["pause_mora"] = parts[-1].get("pause_mora")  # 句の間の息は最後の句の後だけ
    m["is_interrogative"] = parts[-1].get("is_interrogative", False)
    return aps[:i] + [m] + aps[i + n:]


def _num_pair(a: dict, b: dict) -> bool:
    if a.get("pause_mora"):
        return False
    ka, kb = kana(a), kana(b)
    if ka.endswith(NUM_END) and kb.startswith(NUM_HEAD):
        return True
    return ka in NUM_ONLY and kb.startswith("カミ")


def fix(aps: list[dict]) -> tuple[list[dict], list[str]]:
    """つないだ句のカナの一覧も返す (記録用)"""
    done: list[str] = []
    for seq, acc in MANUAL:
        i = 0
        while i <= len(aps) - len(seq):
            if [kana(a) for a in aps[i:i + len(seq)]] == seq and not any(a.get("pause_mora") for a in aps[i:i + len(seq) - 1]):
                aps = _merge(aps, i, len(seq), acc)
                done.append("".join(seq))
            i += 1
    i = 0
    while i < len(aps) - 1:
        a, b = aps[i], aps[i + 1]
        # 「と / いう」: 「と」1 拍が残る → 前 (間 無し) か後ろの「いう」とつなぐ
        if kana(b) == "ト" and i + 2 < len(aps) and kana(aps[i + 2]) == "イウ" and not a.get("pause_mora") and not b.get("pause_mora"):
            done.append(kana(a) + "トイウ")
            aps = _merge(aps, i, 3, None)
            continue
        if kana(a) == "ト" and kana(b) == "イウ" and not a.get("pause_mora"):
            done.append("トイウ")
            aps = _merge(aps, i, 2, 3)  # 「という」は平ら (山 = 最後の拍)
            continue
        # 「オーブ (完全) で・を」: 括弧の後の助詞 1 拍が残る → 「カンゼンデ」「カンゼンオ」に
        if kana(a) == "カンゼン" and len(b["moras"]) == 1:
            done.append("カンゼン" + kana(b))
            aps = _merge(aps, i, 2, None)
            continue
        if _num_pair(a, b):
            done.append(kana(a) + kana(b))
            aps = _merge(aps, i, 2, len(a["moras"]) + b["accent"] if b["accent"] else len(a["moras"]))
            continue  # 3 つ続く数 (サンジュウ / ヨン / カミクライ) も続けてつなぐ
        i += 1
    return aps, done

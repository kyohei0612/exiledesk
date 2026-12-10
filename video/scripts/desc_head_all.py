"""上げ済みの動画すべての説明文の一番上に ExileDesk の段を置く (video/README の決まり 9)。

YouTube の今の説明文をもとにし、途中にある ExileDesk の段
(「▼」で始まり exiledesk.com を含む段) は消して重ねない。
題が同じ data/publish/<name>.json があれば、その説明文も同じ物に直す。
題・タグ・カテゴリは今の物を読んで戻す。
使い方: python -I -X utf8 scripts/desc_head_all.py [--execute]   (既定は試し)
"""

from __future__ import annotations

import json
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from poe2tube.publish.youtube import build_service  # noqa: E402

# オーナー 12-09「かっこよさで」「URL の横に（）で」。
# URL の後の半角スペースは、リンクを括弧まで伸ばさないため
HEAD = "▼ExileDesk-クラフトシミュレーター\nhttps://exiledesk.com （自作ツール・無料）\n\n"


def new_desc(desc: str) -> tuple[str, list[str]]:
    """頭に HEAD を置き、途中の ExileDesk の段を外す。外した段を返す。"""
    if desc.startswith(HEAD):
        return desc, []
    blocks = desc.split("\n\n")
    gone = [b for b in blocks if b.lstrip().startswith("▼") and "exiledesk.com" in b]
    keep = [b for b in blocks if b not in gone]
    return HEAD + "\n\n".join(keep), gone


def uploads(service: Any) -> list[dict[str, Any]]:
    ch = service.channels().list(part="contentDetails", mine=True).execute()
    up = ch["items"][0]["contentDetails"]["relatedPlaylists"]["uploads"]
    ids: list[str] = []
    tok = None
    while True:
        r = (
            service.playlistItems()
            .list(part="contentDetails", playlistId=up, maxResults=50, pageToken=tok)
            .execute()
        )
        ids += [i["contentDetails"]["videoId"] for i in r["items"]]
        tok = r.get("nextPageToken")
        if not tok:
            break
    out: list[dict[str, Any]] = []
    for i in range(0, len(ids), 50):
        out += (
            service.videos().list(part="snippet", id=",".join(ids[i : i + 50])).execute()["items"]
        )
    return out


def main() -> int:
    execute = "--execute" in sys.argv
    service = build_service()
    pubs = {}
    for p in (ROOT / "data" / "publish").glob("*.json"):
        pubs[json.loads(p.read_text(encoding="utf-8"))["title"]] = p
    bad = 0
    before = {v["id"]: v["snippet"]["title"] for v in uploads(service)}
    for v in uploads(service):
        sn = v["snippet"]
        desc, gone = new_desc(sn["description"])
        if desc == sn["description"]:
            print(f"{v['id']} そのまま (もう頭にある) {sn['title'][:30]}")
            continue
        jp = pubs.get(sn["title"])
        print(
            f"{v['id']} 直す json={jp.name if jp else '無し'} 外す段={len(gone)} {sn['title'][:30]}"
        )
        for g in gone:
            print("   外す:", g.replace("\n", " / ")[:120])
        if not execute:
            continue
        body = {
            "id": v["id"],
            "snippet": {
                "title": sn["title"],
                "categoryId": sn["categoryId"],
                "description": desc,
                "tags": sn.get("tags", []),
                "defaultLanguage": sn.get("defaultLanguage", "ja"),
                # 送らないと音声の言語が空になり、自動判定で英語に外れる (12-11)
                "defaultAudioLanguage": sn.get("defaultAudioLanguage", "ja"),
            },
        }
        service.videos().update(part="snippet", body=body).execute()
        if jp:
            meta = json.loads(jp.read_text(encoding="utf-8"))
            meta["description"] = desc
            jp.write_text(json.dumps(meta, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    if execute:  # 読み直して確かめる
        for v in uploads(service):
            sn = v["snippet"]
            d = sn["description"]
            ok = d.startswith(HEAD) and d.count("exiledesk.com") == 1
            ok = ok and before.get(v["id"]) == sn["title"]  # 題が変わっていない
            bad += 0 if ok else 1
            print(f"確かめ {v['id']} {'頭 OK' if ok else 'ずれ'} {sn['title'][:40]}")
        print(f"済み: ずれ {bad} 本")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())

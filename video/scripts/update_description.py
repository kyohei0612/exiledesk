"""上げ済み動画の説明文だけを data/publish/<name>.json の中身に書き換える。

題・タグ・サムネ・公開はさわらない (題とカテゴリとタグは今の物を読んで戻す)。

使い方: python -I -X utf8 scripts/update_description.py <name> <video_id> [--title] [--execute]
--title を付けた時だけ、題も data/publish/<name>.json の title に書き換える (12-19 アクト 5 のサムネ差し替えで足した)。
--execute なしは試し (今の説明文と新しい説明文の頭を出すだけ)。
"""

from __future__ import annotations

import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from poe2tube.publish.youtube import build_service  # noqa: E402


def main() -> int:
    args = sys.argv[1:]
    execute = "--execute" in args
    new_title = "--title" in args
    name, vid = [a for a in args if not a.startswith("--")][:2]
    meta = json.loads((ROOT / "data" / "publish" / f"{name}.json").read_text(encoding="utf-8"))
    service = build_service()
    items = service.videos().list(part="snippet", id=vid).execute()["items"]
    if not items:
        print(f"見つからない: {vid}")
        return 1
    sn = items[0]["snippet"]
    print("題:", sn["title"])
    print("今の説明文の頭:", sn["description"][:120].replace("\n", " / "))
    print("新しい説明文の頭:", meta["description"][:120].replace("\n", " / "))
    title = meta["title"] if new_title else sn["title"]
    if new_title:
        print("新しい題:", title)
    if not execute:
        print("試しでした。書き換えるなら --execute")
        return 0
    body = {
        "id": vid,
        "snippet": {
            "title": title,
            "categoryId": sn["categoryId"],
            "description": meta["description"],
            "tags": sn.get("tags", []),
            "defaultLanguage": sn.get("defaultLanguage", "ja"),
            # 送らないと音声の言語が空になり、自動判定で英語に外れる (12-11)
            "defaultAudioLanguage": sn.get("defaultAudioLanguage", "ja"),
        },
    }
    service.videos().update(part="snippet", body=body).execute()
    got = service.videos().list(part="snippet", id=vid).execute()["items"][0]["snippet"]
    ok = got["description"] == meta["description"] and got["title"] == title
    print("書き換えた:", vid, "一致" if ok else "ずれあり")
    return 0 if ok else 1


if __name__ == "__main__":
    sys.exit(main())

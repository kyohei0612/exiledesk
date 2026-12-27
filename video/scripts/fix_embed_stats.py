"""set_privacy (part="status" に privacyStatus だけ送っていた) で落ちた「埋め込み」「統計の表示」を true に戻す (既定は dry-run).

    python scripts/fix_embed_stats.py                       # 全部の動画の status を読み、控えを書き、戻す物の一覧を出す (書かない)
    python scripts/fix_embed_stats.py --only <id> --execute # 1 本だけ戻す
    python scripts/fix_embed_stats.py --execute             # 対象を全部戻す
    python scripts/fix_embed_stats.py --verify <控え.json>   # 今の status と控えの差が 2 つの欄だけかを照らす

対象 = 公開 (public) で予約が無く、embeddable と publicStatsViewable が「2 つとも」false の物 (set_privacy の跡)。
1 つだけ false の物・非公開・限定公開・予約の物は、Studio でわざと変えた事もあるので触らず一覧に出す (オーナー 12-28「戻して」、ブラック 274)。
送る中身は今の status の書ける欄そのまま + 2 つを true (公開範囲・ライセンス・子ども向けの申告・予約は変えない)。
"""

from __future__ import annotations

import argparse
import json
import sys
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "src"))

from poe2tube.config.settings import get_settings  # noqa: E402
from poe2tube.publish.channel import load_profile  # noqa: E402
from poe2tube.publish.youtube import build_service, publish_lock, verify_channel  # noqa: E402

FIELDS = ("embeddable", "publicStatsViewable")
WRITABLE = (
    "privacyStatus",
    "embeddable",
    "license",
    "publicStatsViewable",
    "publishAt",
    "selfDeclaredMadeForKids",
    "containsSyntheticMedia",
)
BACKUP_DIR = ROOT / "data" / "publish" / "status-backup"


def all_videos(svc) -> list[dict]:  # noqa: ANN001
    ch = svc.channels().list(part="contentDetails", mine=True).execute()["items"][0]
    up = ch["contentDetails"]["relatedPlaylists"]["uploads"]
    ids, tok = [], None
    while True:
        r = (
            svc.playlistItems()
            .list(part="contentDetails", playlistId=up, maxResults=50, pageToken=tok)
            .execute()
        )
        ids += [i["contentDetails"]["videoId"] for i in r["items"]]
        tok = r.get("nextPageToken")
        if not tok:
            break
    out = []
    for k in range(0, len(ids), 50):
        out += (
            svc.videos()
            .list(part="status,snippet", id=",".join(ids[k : k + 50]))
            .execute()["items"]
        )
    return out


def body(v: dict) -> dict:
    st = {k: v["status"][k] for k in WRITABLE if k in v["status"]}
    return {"id": v["id"], "status": {**st, **{f: True for f in FIELDS}}}


def classify(vs: list[dict]) -> tuple[list[dict], list[tuple[dict, str]]]:
    todo, skip = [], []
    for v in vs:
        st = v["status"]
        off = [f for f in FIELDS if st.get(f) is False]
        if not off:
            continue
        if st.get("privacyStatus") != "public" or st.get("publishAt"):
            skip.append((v, f"{st.get('privacyStatus')}{' 予約' if st.get('publishAt') else ''}"))
        elif len(off) < len(FIELDS):
            skip.append((v, f"{off[0]} だけ false (わざとかも)"))
        else:
            todo.append(v)
    return todo, skip


def verify(svc, backup: Path) -> int:  # noqa: ANN001
    old = {v["id"]: v["status"] for v in json.loads(backup.read_text(encoding="utf-8"))}
    now = {v["id"]: v["status"] for v in all_videos(svc)}
    bad = 0
    changed = 0
    for vid, st in old.items():
        cur = now.get(vid)
        if cur is None:
            print("消えた?", vid)
            bad += 1
            continue
        diff = {k for k in set(st) | set(cur) if st.get(k) != cur.get(k)}
        if diff - set(FIELDS):
            print("2 つ以外も違う", vid, sorted(diff))
            bad += 1
        if diff:
            changed += 1
    print(f"照らした {len(old)} 本・変わった {changed} 本・2 つ以外の差 {bad} 本")
    return bad


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--execute", action="store_true")
    ap.add_argument("--only", default=None)
    ap.add_argument("--verify", type=Path, default=None)
    a = ap.parse_args()
    svc = build_service()
    verify_channel(svc, load_profile(get_settings().channel_profile).expected_title)
    if a.verify:
        sys.exit(1 if verify(svc, a.verify) else 0)
    vs = all_videos(svc)
    BACKUP_DIR.mkdir(parents=True, exist_ok=True)
    bk = BACKUP_DIR / f"status-{time.strftime('%Y%m%d-%H%M%S')}.json"
    bk.write_text(
        json.dumps(
            [{"id": v["id"], "title": v["snippet"]["title"], "status": v["status"]} for v in vs],
            ensure_ascii=False,
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )
    print(f"控え {bk} ({len(vs)} 本)")
    todo, skip = classify(vs)
    if a.only:
        todo = [v for v in todo if v["id"] == a.only]
    for v in todo:
        b = body(v)
        sent_diff = {
            k: (v["status"].get(k), b["status"][k])
            for k in b["status"]
            if v["status"].get(k) != b["status"][k]
        }
        print(
            "戻す",
            v["id"],
            v["status"]["privacyStatus"],
            v["snippet"]["title"][:40],
            "変わる欄",
            sent_diff,
        )
    for v, why in skip:
        print(
            "触らない",
            v["id"],
            why,
            v["snippet"]["title"][:40],
            {f: v["status"].get(f) for f in FIELDS},
        )
    print(f"戻す {len(todo)} 本・触らない {len(skip)} 本・全部 {len(vs)} 本")
    if not a.execute:
        print("dry-run でした")
        return
    with publish_lock():
        for v in todo:
            svc.videos().update(part="status", body=body(v)).execute()
            print("戻した", v["id"])


if __name__ == "__main__":
    main()

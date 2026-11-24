"""footage の画面 (アプリを操作した録画) の時刻 → コマ と台本の型."""

from __future__ import annotations

import json
from pathlib import Path

import pytest
from pydantic import ValidationError

from poe2tube.capture.footage import (
    FULL,
    TRACK_MAX_ZOOM,
    box_for,
    camera_track,
    clip_time,
    footage_frames,
    shot_at,
    track_at,
)
from poe2tube.script.model import Scene


def test_shot_at_plays_from_at_and_holds() -> None:
    frames = [Path(f"f{i:05d}.png") for i in range(100)]
    assert shot_at(frames, 24, 1.0, None, 0.0) == frames[24]
    assert shot_at(frames, 24, 1.0, None, 0.5) == frames[36]
    assert shot_at(frames, 24, 1.0, 2.0, 5.0) == frames[48]  # hold で止まる
    assert shot_at(frames, 24, 3.0, None, 9.0) == frames[99]  # 録画の最後で止まる
    assert shot_at(frames, 24, 1.0, None, 0.5, rate=2.0) == frames[48]  # 倍速
    assert shot_at([], 24, 0.0, None, 0.0) is None


def test_scene_footage_needs_clip_and_at() -> None:
    scene = Scene(kind="footage", clip="orbs", at=1.5, hold=3.0)
    assert scene.key()[-7:] == ("orbs", 1.5, 3.0, 1.0, None, None, False)
    with pytest.raises(ValidationError):
        Scene(kind="footage", clip="orbs")
    with pytest.raises(ValidationError):
        Scene(kind="stage", step=1, clip="orbs", at=0)
    with pytest.raises(ValidationError):
        Scene(kind="footage", clip="orbs", at=3.0, hold=1.0)


def test_camera_track_follows_clip_time(tmp_path: Path) -> None:
    """撮りの「寄り」の印から、録画の秒で寄り先と赤い枠が替わる (枠は寄り終えてから)."""
    ev = [
        {"t": 1.0, "what": "開いた"},
        {
            "t": 2.0,
            "what": "寄り " + json.dumps({"z": [100, 100, 400, 300], "m": [120, 120, 200, 160]}),
        },
        {"t": 5.0, "what": "寄り " + json.dumps({"z": None, "m": None})},
    ]
    (tmp_path / "c.events.json").write_text(json.dumps(ev), encoding="utf-8")
    track = camera_track("c", tmp_path)
    assert len(track) == 2
    near = box_for((100, 100, 400, 300), max_zoom=TRACK_MAX_ZOOM)
    assert track_at(track, 1.0) == (FULL, None)  # 最初の印の前は全体
    box, mk = track_at(track, 2.3)  # 寄っている途中は枠を出さない
    assert box not in (FULL, near) and mk is None
    assert track_at(track, 3.0) == (near, (120, 120, 200, 160))
    assert track_at(track, 9.0) == (FULL, None)
    assert camera_track("nothing", tmp_path) == []


def test_camera_track_marks_after_settle(tmp_path: Path) -> None:
    """「印」は寄りをそのままに赤い枠だけ替える (止まった絵で測った枠 → 操作の直後に消す)."""
    z = [100, 100, 400, 300]
    ev = [
        {"t": 1.0, "what": "寄り " + json.dumps({"z": z, "m": None, "x": 2.2})},
        {"t": 2.0, "what": "印 " + json.dumps({"m": [120, 120, 200, 160]})},
        {"t": 3.0, "what": "印 " + json.dumps({"m": None})},
    ]
    (tmp_path / "c.events.json").write_text(json.dumps(ev), encoding="utf-8")
    track = camera_track("c", tmp_path)
    near = box_for((100, 100, 400, 300), max_zoom=2.2)  # 木の箱は台本が上限を上げる
    assert track_at(track, 1.9) == (near, None)
    assert track_at(track, 2.0) == (near, (120, 120, 200, 160))  # 寄りが動かないのですぐ
    assert track_at(track, 3.1) == (near, None)


def test_clip_time_stops_at_hold_and_end() -> None:
    assert clip_time(1.0, None, 0.5, 2.0, 241, 24) == 2.0
    assert clip_time(1.0, 3.0, 9.0, 1.0, 241, 24) == 3.0  # hold で止まる
    assert clip_time(1.0, None, 99.0, 1.0, 241, 24) == 10.0  # 録画の最後で止まる


def test_scene_track_is_footage_only() -> None:
    assert Scene(kind="footage", clip="c", at=0, track=True).track
    with pytest.raises(ValidationError):
        Scene(kind="stage", step=1, track=True)


def test_footage_frames_missing_clip(tmp_path: Path) -> None:
    assert footage_frames("nothing", 24, tmp_path) == []


def test_lint_counts_footage_as_practice() -> None:
    from poe2tube.script.lint import stage_coverage
    from poe2tube.script.model import VideoScript

    line = {"speaker": "metan", "emotion": "normal", "text": "打つわね。"}
    base = {
        "schema": "poe2tube-script/1",
        "title": "t",
        "target_seconds": 60,
        "result_file": "data/results/x.json",
        "sections": [
            {
                "name": "a",
                "target_seconds": 60,
                "lines": [{**line, "scene": {"kind": "footage", "clip": "orbs", "at": 0}}],
            }
        ],
    }
    assert stage_coverage(VideoScript.model_validate(base), None) == []


def test_zoom_box_eases_from_prev_to_cur() -> None:
    from poe2tube.capture.footage import FULL, ZOOM_BOX, ZOOM_SECONDS, zoom_box

    card = ZOOM_BOX["card"]
    assert zoom_box(FULL, card, 0.0) == FULL
    assert zoom_box(FULL, card, ZOOM_SECONDS) == card
    mid = zoom_box(FULL, card, ZOOM_SECONDS / 2)
    assert FULL[1] < mid[1] < card[1]
    for x0, y0, x1, y1 in ZOOM_BOX.values():  # どれも 16:9 (歪まない)
        assert abs((x1 - x0) / (y1 - y0) - 16 / 9) < 0.02


def test_reading_fuda() -> None:
    from poe2tube.script.reading import normalize_speech

    assert normalize_speech("横の札で変えられるの。") == "横のふだで変えられるの。"
    assert normalize_speech("右の%は、14%増加") == "右のパーセントは、14%増加"
    assert normalize_speech("Escか右クリック") == "エスケープか右クリック"
    assert normalize_speech("工程の行を押せば") == "工程のぎょうを押せば"
    assert normalize_speech("黄色の太字") == "きいろの太字"


def test_description_has_x_link() -> None:
    import json
    from pathlib import Path

    from poe2tube.publish.meta import build_description
    from poe2tube.publish.models import ChannelProfile

    raw = json.loads(Path("data/channel/chocobanana.json").read_text(encoding="utf-8"))
    text = build_description("概要", [], ChannelProfile.model_validate(raw))
    assert "▼X (旧Twitter)\nhttps://x.com/chocobanana_HS" in text

"""録画の寄る所・印の名前 (位置は capture/footage.py の CONTENT).

章が増えると伸びるので model.py から分けた。
"""

from __future__ import annotations

from typing import Literal

# 録画の寄る所 (capture/footage.py の ZOOM_BOX、kyohei 2026-10-12「拡大させたりして親切心」)
FootageZoom = Literal[
    "card",
    "history",
    "modlist",
    "tiers",
    "aim",
    "reveal",
    "header",
    "offers",
    "card_rune",
    "spam_open",
    "spam_stats",
    "spam_luck",
    "rel_app",
    "rel_course",
    "rel_step1",
    "rel_step2",
    "sim_goal",
    "sim_start",
    "sim_tools",
    "sim_result_top",
    "sim_result",
    "sim1_steps",
    "sim1_ilvl",
    "sim1_card0",
    "sim1_steps2",
    "sim1_life",
    "sim1_card1",
    "sim1_mana",
    "sim1_ess",
    "sim1_cs",
    "sim1_card4",
    "sim1_go",
    "sim2_dlg_mana",
    "sim2_dlg_b",
    "sim2_top",
    "sim2_tip",
    "sim2_steps",
    "sim2_run",
    "sim2_trial",
    "sim2_tab",
    "sim2_newcopy",
    "sim2_shelf",
    "sim2_undo",
    "sim2_start",
    "sim2_goal",
    "sim2_emu",
    "sim2_save",
    "sim2_close",
    "sim2_band",
    "sim2_view",
    "sim2_plus",
]

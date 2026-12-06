-- 管理画面で週の予定を直す (D-80g)。quality = {tag, value} の JSON (空 = 品質なし)。pinned = 1 は管理画面で直した日。聖別は aims[].noFrac の印で持つ
ALTER TABLE daily_plan ADD COLUMN quality TEXT;
ALTER TABLE daily_plan ADD COLUMN pinned INTEGER NOT NULL DEFAULT 0;

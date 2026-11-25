-- デイリーの初心者コース (D-39、オーナー 11-26)。お題と週の予定に初心者の狙い (空 = 初心者なし)、挑戦の行にコース (easy = 初心者、空 = ハード)。
-- PK (topic_id, nick_id) は替えない = 挑戦は 1 日 1 回のまま
ALTER TABLE daily_topics ADD COLUMN aims_easy TEXT;
ALTER TABLE daily_plan ADD COLUMN aims_easy TEXT;
ALTER TABLE daily_tries ADD COLUMN course TEXT;

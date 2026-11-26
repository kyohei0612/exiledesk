-- デイリーの 2 コースの挑戦 (D-39f、オーナー 11-26「2つ完了で初めて挑戦済みとしてくれ」)。挑戦はお題ごと・コースごとに 1 回 = 主キーにコースを足す。
-- course は空 (NULL) でなく '' = ハード / 'easy' = 初心者 (主キーの列に NULL があると同じ行が 2 つ入るので)。SQLite は主キーを替えられないので作り直して写す。
-- 挑戦中の控え (D-57b) と順位のレシピを開いた記録 (D-50e) も同じくコースを持つ。

CREATE TABLE daily_tries_two (
  topic_id TEXT NOT NULL,
  nick_id TEXT NOT NULL,
  course TEXT NOT NULL DEFAULT '',
  started_at INTEGER NOT NULL,
  submitted_at INTEGER,
  cost REAL,
  rate REAL,
  recipe TEXT,
  checked INTEGER,
  gave_up_at INTEGER,
  note TEXT,
  PRIMARY KEY (topic_id, nick_id, course)
);
INSERT INTO daily_tries_two (topic_id, nick_id, course, started_at, submitted_at, cost, rate, recipe, checked, gave_up_at, note)
  SELECT topic_id, nick_id, COALESCE(course, ''), started_at, submitted_at, cost, rate, recipe, checked, gave_up_at, note FROM daily_tries;
DROP TABLE daily_tries;
ALTER TABLE daily_tries_two RENAME TO daily_tries;

CREATE TABLE daily_live_two (
  topic_id TEXT NOT NULL,
  nick_id TEXT NOT NULL,
  course TEXT NOT NULL DEFAULT '',
  first_at INTEGER NOT NULL,
  at INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  tree TEXT,
  acts TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (topic_id, nick_id, course)
);
-- 今までの控えはその人の挑戦の行のコースで写す (1 お題 1 人 1 行だったので 1 つに決まる)
INSERT INTO daily_live_two (topic_id, nick_id, course, first_at, at, n, tree, acts)
  SELECT l.topic_id, l.nick_id, COALESCE((SELECT t.course FROM daily_tries t WHERE t.topic_id = l.topic_id AND t.nick_id = l.nick_id LIMIT 1), ''), l.first_at, l.at, l.n, l.tree, l.acts FROM daily_live l;
DROP TABLE daily_live;
ALTER TABLE daily_live_two RENAME TO daily_live;

CREATE TABLE daily_views_two (
  topic_id TEXT NOT NULL,
  owner_nick_id TEXT NOT NULL,
  course TEXT NOT NULL DEFAULT '',
  viewer TEXT NOT NULL,
  first_at INTEGER NOT NULL,
  at INTEGER NOT NULL,
  n INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (topic_id, owner_nick_id, course, viewer)
);
INSERT INTO daily_views_two (topic_id, owner_nick_id, course, viewer, first_at, at, n)
  SELECT v.topic_id, v.owner_nick_id, COALESCE((SELECT t.course FROM daily_tries t WHERE t.topic_id = v.topic_id AND t.nick_id = v.owner_nick_id LIMIT 1), ''), v.viewer, v.first_at, v.at, v.n FROM daily_views v;
DROP TABLE daily_views;
ALTER TABLE daily_views_two RENAME TO daily_views;

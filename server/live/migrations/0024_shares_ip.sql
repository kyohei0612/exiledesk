-- 運試しのシェア /s/new にも同じ IP の数の制限 (10 分に 20 本、/r/new と同じ。2026-12-04 オーナー「おすすめ」= イ、設計図 Y-32・Y-94)。
-- ip は recipe_shares と同じく IP をハッシュした頭 8 バイト (IP そのものは置かない、Y-62)。前の行は ip が NULL のまま (数えない)
ALTER TABLE shares ADD COLUMN ip TEXT;
CREATE INDEX IF NOT EXISTS shares_ip_at ON shares (ip, at);

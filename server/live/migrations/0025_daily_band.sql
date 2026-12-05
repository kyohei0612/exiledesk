-- デイリーの提出の 1 個あたりの運の幅 (D-56c、オーナー 12-05 夜「ア」)。端末が出した下の端・上の端 (神、0.1 の丸め)。
-- 空 (NULL) = 幅なし (完成率 80% 未満・検査で外れた・幅の作りより前の提出・サーバーが費用を差し替えた行)
ALTER TABLE daily_tries ADD COLUMN band_lo REAL;
ALTER TABLE daily_tries ADD COLUMN band_hi REAL;

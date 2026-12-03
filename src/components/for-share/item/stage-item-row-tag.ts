/** StageItemCard の MOD の行に出す札 (props.rowTags の値。キーは modId)。tone: bad = 赤・warn = 橙・good = 緑・info = 青 */
export interface RowTag {
  text: string;
  tone: "bad" | "warn" | "good" | "info";
  /** 乗せた時の説明 (無くてよい) */
  title?: string;
  /** true なら MOD の文の代わりに text を行の名前として出す (札の印は出さない。シミュの外れ MOD の行) */
  replace?: boolean;
  /** replace の名前の字を行の元の色 (MOD の青など) のままにする (tone の色を付けない。U-10c、シミュの完成形の段の幅の札) */
  keepColor?: boolean;
  /** true なら行の左の札を側の字だけにする (段の数を出さない。「P 外れ MOD」、未発現の行と同じ形。シミュの外れ MOD の行、view C7) */
  noTier?: boolean;
  /** 行の左の札の段の字を替える (「P4 以下」の「4 以下」。シミュの低い段の狙いの行、S-33g ④) */
  tierNo?: string;
  /** 行の左の札と replace の名前を同じ色に (rgb = "r,g,b"。tone の色より先。シミュの低い段の狙いの行、S-33g ④) */
  rgb?: string;
  /** MOD の文 (または replace の名前) のすぐ後ろに置く色付きの印 (rgb = "r,g,b")。シミュの削減の手前の枠の ▼ 低い / ＝ 同じ / ▲ 高い (S-65c) */
  after?: { text: string; rgb: string; title?: string };
}

/**
 * StageItemCard の MOD の行の右 (札の後ろ) に置く押せる札 (props.rowToggles の値。キーは modId)。押すとカードの toggle (modId) を知らせる。
 * 中身 (何が切り替わるか) は使う画面が持つ。シミュの完成形の「途中で消える / 残る」(オーナー 10-27 夜、スイッチ rowToggle)
 */
export interface RowToggle {
  /** 札の文字 (on の時も同じ物を渡すか、画面の側で替える) */
  text: string;
  /** 押された状態 (色が付く) */
  on: boolean;
  /** 乗せた時の説明 (無くてよい) */
  title?: string;
  /** 押せない (薄く) */
  disabled?: boolean;
}

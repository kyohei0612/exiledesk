/**
 * emu-case-table.ts — エミュの画面の「場面 → 答え」の表 (M-43・M-63・M-51。12-04 決まりの機械管理を強くする、ブラック 263・オーナー「あ」)。
 * import を持たない (台本 scripts/emu-case-table.mjs が node で直に読み、紙 docs/spec/emu.md の ③ H 節の EMU_CASES の印の間を作る)。
 * 答えを出すコードは持ち場の外 (use-held-shares = デザイン、route-race = ジン、StageQualityBar = デザイン) なのでここでは決めず、
 * 台本の --check が本物の関数を本番のデータで回して、全部の場面がこの表の答えと同じかを見る (ずれたら止まる)。
 * 場面を足す時は、全部の答えを書かないと型が通らない (Record)。答えを変える時は、コードの持ち主に頼み、同じ commit でここと紙の行の文を直す。
 */

/** M-43 の行の状態 (MOD 一覧の 1 行。持った物の有無で意味が分かれる物は none で「起きない」) */
export const HELD_STATES = ["rolls", "blocked", "boneOnly", "noWeight", "heldNo", "unseen"] as const;
export type HeldState = (typeof HELD_STATES)[number];
export const HELD_STATE_WORDS: Readonly<Record<HeldState, string>> = {
  rolls: "付く (持っている時は持った物で付く確率が 0 より大きい)",
  blocked: "今付かない (同じ系統・付いている MOD が止める・付いている MOD そのもの・差していないルーン)",
  boneOnly: "冒涜・異界の MOD で骨を持っていない",
  noWeight: "普通の引きに入らない (エッセンス・特殊の MOD・重み 0。持っていない時だけ分ける)",
  heldNo: "持った物では付かない (下限・アイテムレベル・その手の候補に無い)",
  unseen: "回して数える手で 1 度も出なかったが付く候補にある (E-88a)",
};

/** M-43 の画面の出し方 */
export const SHOW_KINDS = ["weight", "held", "dim0", "zero", "under01", "hide", "none"] as const;
export type ShowKind = (typeof SHOW_KINDS)[number];
/** 出し方の言葉と、紙のどの行の文に入っているはずの言い回しか (words が無い物は突き合わせない) */
export const SHOW_WORDS: Readonly<Record<ShowKind, { readonly text: string; readonly row?: string; readonly words?: string }>> = {
  weight: { text: "出やすさ (同じ側の重みの割合)", row: "M-43", words: "出やすさ" },
  held: { text: "持った物で次に付く確率", row: "M-43", words: "それで次に付く確率" },
  dim0: { text: "灰色の 0%", row: "M-43a", words: "灰色の 0%" },
  zero: { text: "0% (灰色にしない)" },
  under01: { text: "`<0.1%`", row: "M-43b", words: "`<0.1%`" },
  hide: { text: "出さない", row: "M-43c", words: "出さない" },
  none: { text: "— (起きない)" },
};

/** M-43 持っていない (free) / 持っている (held) × 行の状態 → 出し方 */
export const HELD_SHOW: Readonly<Record<"free" | "held", Readonly<Record<HeldState, ShowKind>>>> = {
  free: { rolls: "weight", blocked: "dim0", boneOnly: "zero", noWeight: "zero", heldNo: "none", unseen: "none" },
  held: { rolls: "held", blocked: "hide", boneOnly: "hide", noWeight: "none", heldNo: "hide", unseen: "under01" },
};

/**
 * M-43 その部位のブラッド MOD の節 (12-14、v1.0.6 で本番。スイッチ bloodModList は 12-18 に片付けた)。見出し = mod-list の groupLabelOf("blood") の日英、色 = for-share の toneOf の赤。
 * 行は一般の抽選に無いので、持っていない時 = 0% (灰色にしない)、持っている時 = 灰色の行と同じく出さない (M-43c)。
 * 表の無い部位 (blood-mods の bloodModIdsFor が空) は節ごと出さない。modListFor に blood を頼むのは passOnly の画面だけ (via は素通しの for-share)。
 * 台本の --check が全部の部位を回し、紙の M-43 の文に ja・en・words が入っているかも見る。
 */
export const BLOOD_SECTION = {
  group: "blood",
  row: "M-43",
  // スイッチ modTabStone の下の名前 (mod-list の GROUP_JA.blood。重みの断りは節の青の札 = stage-mod-list-look の sectionNote、オーナー 12-15)
  ja: "ブラッド MOD (血の小瓶で付与)",
  en: "Blood mods (from Bloodvials)",
  /** 節の札の色 (toneOf の tab に入っているはずの字) */
  tone: "red",
  show: { free: "zero", held: "hide" } as const satisfies Readonly<Record<"free" | "held", ShowKind>>,
  /** 紙の M-43 の文に入っているはずの言い回し */
  words: ["(赤) に 0% で出す", "表の無い部位は節ごと出さない", "StageModList だけ"],
  passOnly: ["src/views/craft-stage/StageModList.vue"],
  via: ["src/components/for-share/mod-list/ModTable.vue"],
} as const;

/** M-63 今のアイテムから始められない理由を、上から順に確かめる (エンジンの routeFromBlockKey)。key = 理由の鍵 (route-race の OFF_WORDS)、words = 紙の M-63 の行の文に入っているはずの言い回し */
export const ROUTE_FROM_CHECKS: readonly { readonly key: string; readonly when: string; readonly words: string }[] = [
  { key: "notRare", when: "レアでない", words: "レア" },
  { key: "corrupted", when: "コラプトしている", words: "コラプトしていない" },
  { key: "noMods", when: "MOD が 1 つも無い", words: "MOD のある" },
];
/** M-63 確かめる場面 (この全部の組で、上の順の答えとエンジンが同じか見る) */
export const ROUTE_FROM_RARITIES = ["normal", "magic", "rare", "unique"] as const;

/** M-51 品質の − / + の長押し (ミリ秒) と 1 回の幅 (%)。コードは for-share の StageQualityBar (デザイン)、台本がファイルから読んで比べる */
export const QUALITY_HOLD = {
  /** 押した時に 1 つ動かしてから、続けて動き始めるまで */
  firstMs: 400,
  /** 続けて動く間 */
  everyMs: 60,
  /** 1 回の幅 */
  step: 1,
} as const;
/** M-51 紙の行の文に入っているはずの言い回し ({sec} = 秒) */
export const QUALITY_HOLD_WORDS = { firstMs: "{sec} 秒後から", everyMs: "{sec} 秒ごと", step: "{v}% ずつ" } as const;

/**
 * M-16c 石板 (12-25): エミュに出す物を本物の関数で回して比べる (emu-case-table --check)。
 * kinds = ベース選びに tablets を渡した時に増える石板の数 (渡さないシミュは 0)、start = 選んだ時のレアリティ、
 * quality = 品質の帯を出すか (エンジンの hasQuality)、shelf = 石板の時だけ棚に足す鍵 (tabletShelf。石板でない品は 0)、
 * words = 紙の M-16c の行の文に入っているはずの言い回し
 */
export const TABLET_EMU = {
  row: "M-16c",
  kinds: 8,
  start: "normal",
  quality: false,
  shelf: ["ancient_infuser"],
  words: ["8 種", "シミュの一覧には出さない", "古代のインフューザー", "hasQuality"],
} as const;

/**
 * M-16d ウェイストーン (12-26): エミュに出す物を本物の関数で回して比べる (emu-case-table --check)。
 * kinds = waystones を渡した時に増えるウェイストーンの数 (渡さないシミュは 0)、start = 選んだ時のレアリティ、quality = 品質の帯を出すか (hasQuality)、
 * shelf = ウェイストーンの時だけ棚に足す鍵 (waystoneShelf。ほかの品は 0)、bones = 棚の骨 (bonesFor)、chaosOmens = カオスを持った時のお告げに入るウェイストーンだけのお告げの数 (金の指輪は 0)、
 * rewardsUp = 変成 → 王者 → 高貴 と打つたびにご褒美の合計 (waystoneRewardsOf の 5 つの和) が上がるか、words = 紙の M-16d の行の文に入っているはずの言い回し
 */
export const WAYSTONE_EMU = {
  row: "M-16d",
  kinds: 16,
  start: "normal",
  quality: false,
  shelf: [],
  bones: ["desecrate"],
  chaosOmens: 4,
  rewardsUp: true,
  words: ["16 ティア", "シミュの一覧には出さない", "ご褒美の合計", "waystoneRewardsOf", "品のレア度", "重みはみな同じ (公表なし)"],
} as const;

/**
 * M-15c アイテムの保存 (12-26、要望 939d54db): 置き場の鍵・数を本物のファイルの字で比べる (emu-case-table --check)。
 * key = localStorage の鍵 (stage-saves.ts の KEY)、cap = 保存できる数 (SAVE_CAP。シミュのレシピの RECIPE_CAP と同じ数のはず)、
 * words = 紙の M-15c の行の文に入っているはずの言い回し
 */
export const SAVE_EMU = {
  row: "M-15c",
  key: "exiledesk.stage.saves.v1",
  cap: 15,
  words: ["アイテムの保存・一覧", "15 個まで", "exiledesk.stage.saves.v1", "2 タップ", "playBack"],
} as const;

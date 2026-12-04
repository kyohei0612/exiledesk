/**
 * shelf-band-table.ts — MOD 一覧の窓の帯に並べる棚の種類の表 (shared-ui U-12e。段 3、12-04 デザイン部長。オーナー 12-03「機械的に管理しようルールを全て」)。
 * 正はこの表 1 枚。紙 shared-ui.md の U-12e の表は台本 scripts/shared-ui-table.mjs がここから作る (手で書き換えない)。
 * 棚の種類 (ORBS の kind) を足すと、ここに答え (帯に出すか・訳) を書くまで型が通らない。
 * import を持たない (台本が node で直に読むため)。
 */

/** 棚のオーブの種類 (craft-stage-shelf.ts の ORBS の kind。並びは棚の並び) */
export const ORB_KINDS = ["transmute", "augment", "regal", "alchemy", "exalt", "chaos", "annul", "other", "flux", "quality"] as const;
export type OrbKind = (typeof ORB_KINDS)[number];

export interface BandRule {
  /** 紙に出す名前 */
  ja: string;
  /** 帯に並べるか (並べる物は格ごと全部、いつも同じ場所・同じ並び) */
  band: boolean;
  /** 訳 (紙に出す) */
  why: string;
}

/** 帯に並べるのは MOD をランダムで付ける挙動の物だけ (オーナー 11-12「MODランダムで付ける系の挙動の奴のみでいいんじゃねっておもうんだよな」「王者もいれておｋ」) */
export const BAND_RULES: Record<OrbKind, BandRule> = {
  transmute: { ja: "変成", band: true, why: "ランダムで付ける" },
  augment: { ja: "増強", band: true, why: "ランダムで付ける" },
  regal: { ja: "王者", band: true, why: "ランダムで付ける (オーナー 11-12「王者もいれておｋ」)" },
  alchemy: { ja: "錬金", band: false, why: "木の棚から外した" },
  exalt: { ja: "高貴", band: true, why: "ランダムで付ける" },
  chaos: { ja: "カオス", band: true, why: "ランダムで付ける (1 つ消して 1 つ付ける)" },
  annul: { ja: "消去", band: false, why: "付けない (消すだけ)" },
  other: { ja: "その他 (神・フラクチャー・ヒネコラ)", band: false, why: "付けない" },
  flux: { ja: "フラックス", band: false, why: "付けない (耐性の変換)" },
  quality: { ja: "品質", band: false, why: "付けない" },
};

/** 骨は帯に並べる (冒涜もランダムで付ける)。ただし下の物は出さない */
export const BAND_BONE_OUT: readonly { key: string; ja: string; why: string }[] = [
  { key: "desecrate_gnawed", ja: "噛み切られた骨", why: "アイテムレベル 64 以下だけの物 (オーナー 11-12「ア」= 帯から外す)" },
];

/** 帯に出すか (棚の種類) */
export const inBand = (kind: OrbKind): boolean => BAND_RULES[kind].band;
/** 帯に出さない骨か */
export const boneOutOfBand = (key: string): boolean => BAND_BONE_OUT.some((b) => b.key === key);

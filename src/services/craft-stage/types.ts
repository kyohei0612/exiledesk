/**
 * クラフトステージの中で持つアイテムの状態 (2026-09-27、ADR-001 docs/decisions/001-craft-stage.md)
 *
 * 計算機のシミュレーター (sim-route) は「狙いか外れか」に畳んだ抽象の状態しか持たないので、実演用に
 * **表示に要る全部** (どの MOD のどの段か、数値まで) を持つ型を別に作る。書き出す時は contract.ts (snake_case) に直す。
 */
import type { ItemBase } from "../../vendor/poe2htc/engine/types";

export type StageRarity = "normal" | "magic" | "rare" | "unique";
export type StageSide = "prefix" | "suffix";

/** アイテムに付いている MOD 1 つ (数値まで確定した物) */
export interface StageMod {
  modId: string;
  family: string;
  side: StageSide;
  /** 段の添字 (Mod.tiers の。大きいほど上の段) */
  tierIndex: number;
  /** 段の表示 (T1 が一番上) */
  tierName: string;
  /** 段の名前 (MOD の接頭 / 接尾語、例 "Hale")。無ければ "" */
  affix: string;
  /** その段の MOD レベル (Tier.ilvl) */
  modLevel: number;
  /** 転がった数値 (段の範囲の中から) */
  values: number[];
  ranges: number[][];
  /** values と同じ並びの stat の id (データの段の stats)。武器・防具の数値への反映と PoB に使う (要望 ⑰-2) */
  stats?: string[];
  textJa: string;
  textEn: string;
  /** MOD のタグ (データの mod.tags。カタリストで伸びるか・&tags=1 の札。要望 ㉔、2026-10-02) */
  tags?: string[];
  fractured?: boolean;
  /** 1.0 の印 (フォージマーク・ブラッドマーク、E-43)。fractured が無い間はリフォージ待ちの印、立てば印で固定になった MOD (数は E-43a) */
  mark?: "forgemark" | "bloodmark" | "upgrade";
  /** 印を付けた素材の英語名 (marks-db-100.json の鍵。リフォージで付く MOD の pool を引く) */
  markBy?: string;
  desecrated?: boolean;
  /** 特殊 MOD のルーン (コルの狩りなど) の MOD = そのルーンの id。重みは公開データに無く仮定 (要望 ㉙) */
  rune?: string;
  /** アルダーのルーンで属性を変えた MOD = 変える前の文 (要望 ㉙) */
  convertedFrom?: string;
  /** フラックスで変えた MOD (札を「アルダー」にしない。ゲームでは普通の MOD) */
  convertedBy?: "flux";
  /** エッセンスの MOD (普通・パーフェクトとも。1 つのアイテムに 1 つまで、アストリッドの創造性で 2 つ) */
  crafted?: boolean;
  /** アビサルロードの紋章 (深淵のエッセンス、crafted も立つ)。次の骨はこれを置き換え、段の下限は markFrom から (E-65、markFloorOf) */
  abyssMark?: boolean;
  /** 紋章が消した元の MOD の段のレベル (E-65)。無ければ (空きに付いた紋章・前の保存) 下限なし */
  markFrom?: number;
  /**
   * 骨で付いたまだ発現していない冒涜 MOD (ゲームと同じく、発現の時に 3 つから選ぶ)。floor は古びた骨の段の下限、
   * altered は変質した鎖骨 (異界の MOD も出る)、faction は王 / 君主 / 黒血のお告げで絞った勢力のタグ
   */
  /** 聖別で掛けた倍率と、掛ける前の値 (聖別の帯で倍率を後から決め直す。apply-vaal.ts の applySanctifySet) */
  sanctify?: { base: number[]; k: number };
  unrevealed?: { floor: number; altered: boolean; faction: string | null; plain?: boolean; /** 噛み切られた骨で付けた (冒涜専用の MOD はアイテムレベルの決まりのまま) */ gnawed?: boolean };
}

export interface StageItem {
  /** ベースの英語名 (Mnemonic Ring) */
  base: string;
  baseJa: string;
  /** そのベースの MOD の置き場と枠 (計算機と同じ ItemBase) */
  cls: ItemBase;
  itemLevel: number;
  rarity: StageRarity;
  prefixes: StageMod[];
  suffixes: StageMod[];
  quality: number;
  /** 品質の種類 (カタリストのタグ。指輪・アミュレット・ジュエルと、カタリストも使えるベース) */
  qualityTag?: string | null;
  /** ベースの品質とは別のカタリストの品質 (グラスピングメイル「Catalysts can be applied to this item」。指輪・アミュレットは quality がそのままカタリストの品質) */
  catalystQuality?: number;
  /** 品質の上限を手で決めた値 (品質の帯のプルダウン。エッセンスを毎回打たずに上限を広げて試す。無ければ足し算の上限 qualityFieldMax) */
  qualityCap?: number | null;
  /** ソケットの数 (アーティファサー、ヴァール) */
  sockets?: number;
  corrupted: boolean;
  /** ヴァールのエンチャント (コラプトで付く。1 つまで) */
  enchant?: { id: string; textJa: string; textEn: string } | null;
  /** アーキテクトオーブで足した 2 つ目のエンチャント (要望 ㉞-3) */
  enchant2?: { id: string; textJa: string; textEn: string } | null;
  /** 聖別 (聖別のお告げ + 神)。コラプトと同じくもう手を加えられない */
  sanctified?: boolean;
  /** 未鑑定 (false)。MOD を隠す。鑑定の巻物で true。無ければ鑑定済み (POE2Tube 要望 ⑧) */
  identified?: boolean;
  /** 壊れた (可能性のオーブの外れ)。以後何も打てない */
  destroyed?: boolean;
  /** ユニークになった時の名前 (英語 / 日本語) */
  unique?: { en: string; ja: string } | null;
  /** スキルジェムのサポート枠の数 (宝飾職人のオーブ) */
  gemSockets?: number;
  /** ミラー (カランドラの鏡で作った写し)。以後何も打てない */
  mirrored?: boolean;
  /** 予見 (ヒネコラの髪束)。次に打つ手の結果が先に見える。アイテムが変わると消える */
  foreseen?: boolean;
  /** ヴァールサイフォナーのキル閾値 (数値は公開されていないので付いたことだけ) */
  siphoner?: boolean;
  /** 拾ったシャードの数 (キー → 個数)。10 個でオーブになる。アイテムの状態ではないが、手順の流れで持ち回すためここに置く */
  shards?: Record<string, number>;
  /** ソケットにはめたオーグメント (ルーン)。はめた順。要望 ⑰-1 */
  augments?: StageAugment[];
  /** ユニークにヴァールで掛かった各行の倍率 (0.78〜1.22。要望 ㉞-5) */
  uniqueScale?: number[];
  /** 固有 MOD・ユニークの効果の値を振る種 (手順の seed。roll-text.ts、要望 ㉝ の 5) */
  rollSeed?: number;
  /** 暗黙の MOD の数値を振り直した回数 (神のオーブ・祝福のお告げ。roll-text.ts の rollImplicitLines が種に混ぜる。2026-10-12) */
  implicitRoll?: number;
  /** 暗黙の MOD の値を手で決めた物 (行の番号 → 範囲ごとの値、伸びる前)。暗黙の行の上下のボタン (iset の手)。振り直すと消える */
  implicitFixed?: Record<number, number[]>;
  /** 石板の使える回数 (古代のインフューザーで +10 された後。無ければベースの暗黙の数、apply-tablet.ts の tabletUsesOf。E-18f) */
  tabletUses?: number;
  /** 解呪 / サルベージで無くなった (POE2Tube 要望 ⑰-5)。以後何も打てない */
  disposed?: "disenchant" | "salvage";
  /** 解呪 / サルベージで手に入った品質カレンシー (キー → 個数)。シャードは shards の方 */
  gained?: Record<string, number>;
}

/** ソケットにはめたルーン 1 つ (その部位での効き目) */
export interface StageAugment {
  /** 手順のキー (rune:<英語名>) */
  key: string;
  en: string;
  ja: string;
  /** 効き目の部位の言葉 (マーシャル武器 / 防具 …) */
  cat: string;
  textJa: string;
  textEn: string;
  /** stat の id と値 (武器・防具の数値への反映と PoB に使う) */
  stats: Array<{ id: string; value: number }>;
}

/** 1 手の結果 */
export interface StageApply {
  /** 打てたか。打てない手は item がそのまま */
  applied: boolean;
  reason?: string;
  item: StageItem;
  added: StageMod[];
  removed: StageMod[];
  /** この手で食ったお告げ (持っていても関係の無い物は残る) */
  omensUsed?: string[];
  /**
   * 弾かれたのが当たり所 (乱数で選んだ MOD・側) のせい。打つ前には分からない = 棚からは消さない、押して初めて弾かれる
   * (2026-10-12 オーナーの方針「結果をリークしない、書いてある効果どおり自由に」。弾かれた手はカレンシーを減らさない)
   */
  random?: boolean;
  /** 弾かれたのがこの付け方のせい (指名の手。品の状態ではなく、別の付け方なら付きうる。画面は付け方の行を灰色にして理由を出す、M-19) */
  way?: true;
  /** 画面に出す一言 (MOD の足し引きが無い手の結果。祝福のお告げ・可能性のお告げで壊れなかった時など、2026-10-05) */
  note?: string;
  /** この手で使ったカレンシーの数 (無ければ 1)。カタリストは 1 手で上限まで盛るので、上げた品質 ÷ 1% 個 (2026-10-05) */
  count?: number;
  /** 指名で付けた MOD と、指名しなかったら付く確率 (要望 ⑱-1) */
  picked?: Array<{ modId: string; tierName: string; chance: number }>;
  /** 乱数で付いた MOD と、付いた瞬間のその段の確率 (2026-10-09 オーナー「1 回 1 回に確率表示。今の MOD が確率低いのが付いたのか」) */
  rolled?: Array<{ modId: string; tierName: string; chance: number }>;
  /** 指名が通らなかった (手順の再生はエラーで止める) */
  pickError?: boolean;
  /**
   * オーグメント (ルーン) をはめた手 (2026-10-03): どのソケット (1 から) に何を、置き換えた時は外れた物と、その行き先
   * ("destroyed" = 壊れて戻らない。src/services/craft-stage/augment-rules.ts の決まり)
   */
  /** 耐性のフラックス (2026-10-04): 変えた MOD と変えた先の属性 (アルダーのルーンと同じ形) */
  converted?: { element: string; mods: Array<{ from: StageMod; to: StageMod }> };
  /** 抽出のオーブで取り戻したオーグメント (ソケットバウンドでない物。要望 ㉝ の 13) */
  returned?: StageAugment[];
  augment?: { socket: number; put: StageAugment; replaced: StageAugment | null; replacedGoes: "destroyed" | null; /** 傑作のルーンで 1 段上げた (replaced = 上げる前) */ upgraded?: boolean;
    /** アルダーのルーン (要望 ㉙): 変えた MOD (from = 前、to = 後) と、変えた先の属性 */
    converted?: { element: string; mods: Array<{ from: StageMod; to: StageMod }> } };
}

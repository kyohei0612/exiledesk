/**
 * emu-rule-table.ts — エミュの画面で結果を決める数と分けの表 1 枚 (emu.md ③ H の正、12-04 段 3。オーナー 12-03 夜「機械的に管理しようルールを全て」)。
 * import を持たない (台本 scripts/emu-rule-table.mjs が node で直に読み、紙 docs/spec/emu.md の H 節を作る)。
 * 画面 (StageAimPanel・StageRoutesPage・StageRouteLuck・aim-state) はここから読むだけ。数を変える時はここだけ直し、台本で紙を作り直す。
 * 新しい回し方 (エンジンの AimChainMode) が増えると、AIM_HOW にその文を書くまで StageAimPanel の型が落ちる。
 * 持ち場の外の数 (LOG_KEEP・ROUTES_MAX・RARE_CHANCE) は持ち主のファイルが正で、台本がそのファイルから読んで紙に出す (OUTSIDE_NUMS)。
 */

/** M-30・M-31・M-31b・M-34 次の手で狙うの確率の一覧 */
export const AIM_ODDS = {
  /** 狙える MOD の数 (M-30。全部揃って当たり) */
  max: 6,
  /** 既定で出す行の数 (残りは畳む。M-31) */
  top: 5,
  /** 打ち方ごとに打って数える回数 (M-31) */
  trials: 2000,
  /** 数える乱数の種 (毎回同じ数字になるように) */
  seed: 17,
  /** 当たりの式 (エンジンの aimHits の設定)。sameText = 同じ系統・同じ文の別 MOD も当たり、essence = 同じ系統・同じ文のエッセンスの MOD も当たり (M-31b) */
  hit: { sameText: true, essence: true },
  /** 出し直しを一度に回す長さ (ミリ秒。画面を止めない、M-34) */
  sliceMs: 30,
} as const;

/** M-31 の並び (上から順に比べる)。画面は StageAimPanel の byValue */
export const AIM_ORDER: readonly string[] = ["当たるまで続けた時の確率の高い順", "同じなら付くまでの平均費用 (1 回の値段 ÷ 確率) の安い順。値段の分からない物は後ろ"];
/** M-31 一覧に出さない行 */
export const AIM_HIDE: readonly string[] = ["確率 0% の行", "コラプトさせる物 (エンジンの aimCombos が組まない)"];

/** M-33 回すの回数 (毎回今の状態から、毎回別の乱数) と既定 */
export const AIM_ROLLS = [10, 100, 1000] as const;
export const AIM_ROLL_DEFAULT: (typeof AIM_ROLLS)[number] = 100;

/** 回し方 (エンジンの AimChainMode と同じ 4 つ) */
export const AIM_MODES = ["reveal", "bone", "spam", "keep"] as const;
export type AimMode = (typeof AIM_MODES)[number];
/** M-31 行を開いた時の「数えた回し方」の文。n = 打ち方の名前、om = お告げの一言 (お告げが無ければ空)。[日本語, 英語] */
export const AIM_HOW: Readonly<Record<AimMode, (n: string, om: string) => readonly [string, string]>> = {
  reveal: () => ["発現 (アビスの反響で 1 回引き直し) を、今の状態から繰り返す。候補に出れば当たり。", "Reveal (one reroll with Omen of Abyssal Echoes), repeated from the current state. A hit if the target is offered."],
  bone: (n, om) => [`${n} → 発現 (アビスの反響で 1 回引き直し)。候補に出れば当たり。毎回今の状態に戻して打ち直す。${om}`, `${n} → reveal (one reroll with Omen of Abyssal Echoes). A hit if the target is offered. Restarts from the current state every time. ${om}`],
  spam: (n, om) => [`${n} を続けて打つ (カオススパム)。今の MOD が消えても狙いが揃えば当たり。外れたらその結果に続けて打つ。${om}`, `${n} is used repeatedly (Chaos spam). A hit when all targets are on, even if current mods were removed. A miss keeps going from the result. ${om}`],
  keep: (n, om) => [`${n} を続けて打つ (外れても今の MOD が残っていればそのまま)。狙いが揃えば当たり。今の MOD が消えたら今の状態に戻す。${om}`, `${n} is used repeatedly (a miss keeps going while the current mods stay). A hit when all targets are on. Restarts from the current state when a current mod is removed. ${om}`],
};
/** お告げの一言 (お告げを掛けた打ち方だけ。アビスの反響は数えない)。[日本語, 英語] */
export const AIM_HOW_OMEN = ["お告げは毎回掛け直し。", "Omens are reapplied every time. "] as const;

/** M-61 スパムシミュレーターの人数 (1 通りごと) と、% でなく「何位」で出す人数の上限 */
export const SPAM_PEOPLE = {
  /** PC で札ごとに選べる人数 (オーナー 12-26「30、100、500で頼むわ」。10-31〜12-26 は 30 人だけ、12-26 の朝に 100 人だけ) */
  pcChoices: [30, 100, 500],
  /** PC の既定の人数 (オーナー 12-26「デフォは30とする」) */
  pcDefault: 30,
  /** スマホ (2026-10-19 オーナー「スマホだと 10 人だな規模感的に」) */
  phone: 10,
  /** この人数以下は「何位」(自分を入れて people + 1 人の中)、超えたら % */
  byPlaceMax: 20,
} as const;

/** 紙の H 節に出す、持ち場の外のファイルが正の数 (台本がファイルから `export const <名前> = <値>` を読む。ここに値は書かない) */
export const OUTSIDE_NUMS: readonly { readonly name: string; readonly file: string; readonly row: string; readonly what: string; readonly words: string }[] = [
  { name: "LOG_KEEP", file: "src/state/craft-stage.ts", row: "M-45", what: "Web の工程に残す手の数", words: "最近 {v} 手まで" },
  { name: "ROUTES_MAX", file: "src/state/web-page.ts", row: "M-60", what: "スパムシミュの狙いの数", words: "{v} つまで" },
  { name: "RARE_CHANCE", file: "src/utils/format-pct.ts", row: "M-46", what: "珍しい段 (付いた瞬間の確率がこれ以下)", words: "{pct} 以下" },
];

/** 紙の H 節の数の表の行 (表の中の数)。words = 紙の行の文に入っているはずの言い回し ({v} が値)。台本が紙の行の文と突き合わせる */
export const TABLE_NUMS: readonly { readonly name: string; readonly value: number | readonly number[]; readonly row: string; readonly what: string; readonly words?: string }[] = [
  { name: "AIM_ODDS.max", value: AIM_ODDS.max, row: "M-30", what: "次の手で狙うの狙いの数", words: "{v} つまで" },
  { name: "AIM_ODDS.top", value: AIM_ODDS.top, row: "M-31", what: "確率の一覧で既定で出す行", words: "上位 {v} を出し" },
  { name: "AIM_ODDS.trials", value: AIM_ODDS.trials, row: "M-31", what: "打ち方ごとに打って数える回数" },
  { name: "AIM_ODDS.seed", value: AIM_ODDS.seed, row: "M-31", what: "数える乱数の種" },
  { name: "AIM_ODDS.sliceMs", value: AIM_ODDS.sliceMs, row: "M-34", what: "出し直しを一度に回す長さ (ミリ秒)" },
  { name: "AIM_ROLLS", value: AIM_ROLLS, row: "M-33", what: "回すの回数", words: "{list} 回打った" },
  { name: "AIM_ROLL_DEFAULT", value: AIM_ROLL_DEFAULT, row: "M-33", what: "回すの既定の回数" },
  { name: "SPAM_PEOPLE.pcChoices", value: SPAM_PEOPLE.pcChoices, row: "M-61", what: "スパムシミュの札ごとに選べる人数 (PC)", words: "{list} 人" },
  { name: "SPAM_PEOPLE.pcDefault", value: SPAM_PEOPLE.pcDefault, row: "M-61", what: "スパムシミュの既定の人数 (PC)", words: "既定は {v} 人" },
  { name: "SPAM_PEOPLE.phone", value: SPAM_PEOPLE.phone, row: "M-61", what: "スパムシミュの人数 (スマホ)", words: "スマホは {v} 人" },
  { name: "SPAM_PEOPLE.byPlaceMax", value: SPAM_PEOPLE.byPlaceMax, row: "M-61", what: "「何位」で出す人数の上限", words: "{v} 人以下" },
];

/** M-31b の当たりの設定を紙の言葉で */
export const HIT_LABEL: Readonly<Record<keyof typeof AIM_ODDS.hit, string>> = {
  sameText: "同じ系統・同じ文の別 MOD も当たり",
  essence: "同じ系統・同じ文のエッセンスの MOD も当たり (段は段の名前の T で比べる)",
};

/**
 * daily-rows-table.ts — デイリーの「印だけだった行」を表にした物 (12-04 デイリー部長、ブラック 263 の頼み・オーナー 12-04「あ、い」)。
 * 正はこの表。設計図 daily.md の D-03g・D-04・D-05・D-39g・D-58d・D-101 の行は、台本 scripts/daily-rows-table.mjs がここ (と下のコード) から作る (手で書き換えない)。
 *   WEEK_SLOTS    曜日の部位 (D-05)。部位の中身 (どの種類が入るか) は daily-gen.ts の SLOT_HAS、今ベースのある種類はエンジンから台本が引く
 *   NO_FRAC_AIMS  お題ごとにフラクチャーできない MOD (D-03g)。daily-cost.ts の noFracOf が読む
 *   TIER_RULE     段の下限 (D-04)。daily-gen.ts の floorTierOf が読む
 *   COURSE_MARKS  師範代・見習い (D-39g)。サーバー two.ts の markOf と画面 DailyName.vue が読む
 *   ALIGN_FAMILY  運の手の系統の例 (D-58d)。台本がシミュの handFamily で確かめる。門の日は daily-rules-table.ts の DAY_GATES.align
 *   ROW_TEXT      紙の行の文 (上の表の値を差し込む)。称号 (D-101) の顔ぶれは daily-titles.ts の TITLES から台本が作る
 * 新しい曜日の部位・印を足す時は、名前の型 (SlotId・MarkId) に足すと、表と SLOT_HAS に全部書くまで型が通らない。
 */
import { DAY_GATES } from "./daily-rules-table";

/** 曜日の部位の名前 (0 = 月 の順) */
export type SlotId = "oneHand" | "twoHand" | "offHand" | "headHands" | "body" | "feetWaist" | "jewellery";
export type WeekSlot = {
  id: SlotId;
  /** 曜日 (紙の表の左) */
  day: string;
  /** 部位の札 (画面・紙) */
  ja: string;
  en: string;
  /** エンジンの部位の表にまだ無いので山に入らない種類 (入ったら台本が知らせる = この欄から外す) */
  notYet?: readonly string[];
  /** 紙の表の右の列に足す言葉 */
  note?: string;
};
/** 曜日の部位 (D-05、0 = 月)。並びが曜日 */
export const WEEK_SLOTS = [
  { id: "oneHand", day: "月", ja: "片手武器", en: "One-handed weapons", notYet: ["Claw", "Dagger", "Flail", "One Hand Sword", "One Hand Axe"] },
  { id: "twoHand", day: "火", ja: "両手武器", en: "Two-handed weapons" },
  { id: "offHand", day: "水", ja: "オフハンド", en: "Off-hands", note: "ジュエルは出さない = ノーマルの無いベース" },
  { id: "headHands", day: "木", ja: "兜・手袋", en: "Helmets & gloves" },
  { id: "body", day: "金", ja: "鎧", en: "Body armour" },
  { id: "feetWaist", day: "土", ja: "靴・ベルト", en: "Boots & belts" },
  { id: "jewellery", day: "日", ja: "アミュ・指輪", en: "Amulets & rings" },
] as const satisfies readonly WeekSlot[];

/** フラクチャーできない MOD の決まり 1 つ (D-03g)。note = 注意書き [日, 英] */
export type NoFracRule = { mods: readonly string[]; note: readonly [string, string] };
/** 日付の表の 1 行。paper = 紙に出す言葉 (お題のベースと MOD の名前) */
type NoFracDay = NoFracRule & { paper: { base: string; mod: string } };
/**
 * お題ごとにフラクチャー予定に選べない MOD と注意書き (D-03g、11-24 オーナー「単純にこのお題では聖別視野に入れたクラフトです的な注意書きから、フラクチャー禁止したいんよねミニオン4」)。
 * キーはお題の日 "YYYY-MM-DD"。始め方の 2 段目 (DailyFracPick) はこの MOD の行を出さず注意書きを出し、検算 (runCost) はこの MOD を ✦ にした提出を数えない
 */
export const NO_FRAC_AIMS: Readonly<Record<string, NoFracDay>> = {
  "2026-11-24": {
    mods: ["Sceptres/GlobalIncreaseMinionSpellSkillGemLevelWeapon"],
    note: ["このお題は聖別を入れて組むクラフトです。ミニオンのレベルはフラクチャーできません。", "This topic is meant to be crafted with Sanctification. Minion skill levels cannot be fractured."],
    paper: { base: "ラトリングセプター", mod: "ミニオンスキルのレベル +4" },
  },
  // 11-25 オーナー「今日のお題はこっちが任意で調整しよ。昨日と同じく聖別お題でスキル４不可にしてティア１オールで」(ブラック 167 経由)
  "2026-11-25": {
    mods: ["Wands/GlobalIncreaseSpellSkillGemLevelWeapon"],
    note: ["このお題は聖別を入れて組むクラフトです。スペルスキルのレベル +4 はフラクチャーできません。", "This topic is meant to be crafted with Sanctification. The +4 Spell Skill level mod cannot be fractured."],
    paper: { base: "決闘のワンド", mod: "全てのスペルスキルのレベル +4" },
  },
};

/**
 * 段の下限 (D-04)。floor = ハードのお題の普通の MOD とルーンの MOD を揃える段 (12-07 のお題から、オーナー 12-06「例のT1特例以外基本のティアをT3以上に設定してくれ」。前は T2 = 11-28〜12-06 のお題)。
 * skill = スキルのレベル系の段 (オーナー 11-27「あ、スキルレベルは今まで通りT1で」。コードは「付く中で一番上の段」= T1 を求める)。easy = 初心者の狙い (D-39b ⑦)。
 * from = 今の floor が効く最初のお題の日。before = その前の日のお題の段 (記録の紙)
 */
export const TIER_RULE = { floor: 3, skill: 1, easy: 3, from: "2026-12-07", before: "11-28〜12-06 のお題は T2・11-26・11-27 のお題は T1 = 前の D-04" } as const;

/** 師範代・見習いの印の名前 (順位の行の mark) */
export type MarkId = "mentor" | "apprentice";
export type CourseMark = {
  /** 印が付く行のコース */
  row: "easy" | "hard";
  /** 先に始めていたもう片方のコース */
  first: "easy" | "hard";
  ja: string;
  en: string;
  /** 挑むボタン (紙の言葉) */
  button: string;
  /** 字の色 (紙の言葉) */
  look: string;
};
/** 師範代・見習い (D-39g、オーナー 11-26)。同じお題で同じ人の first のコースの行が先に始まっていれば、row のコースの行に印 */
export const COURSE_MARKS = {
  mentor: { row: "easy", first: "hard", ja: "師範代", en: "Mentor", button: "初心者へ指南する", look: "淡い金" },
  apprentice: { row: "hard", first: "easy", ja: "見習い", en: "Apprentice", button: "ハードに挑戦する", look: "淡い緑" },
} as const satisfies Record<MarkId, CourseMark>;
/** そのコースの行に付く印の名前 (コースが表に無ければ null) */
export const markOfCourse = (course: string): MarkId | null => {
  for (const [id, m] of Object.entries(COURSE_MARKS)) if (m.row === course) return id as MarkId;
  return null;
};

/** 運の手の系統の例 (D-58d ①)。[カレンシーの鍵, 系統]。台本がシミュの handFamily に通して同じか見る */
export const ALIGN_FAMILY = [
  ["exalt", "exalt"],
  ["exalt_greater", "exalt"],
  ["exalt_perfect", "exalt"],
  ["regal_perfect", "regal"],
  ["desecrate_ancient", "desecrate"],
  ["essence:perfect:life", "essence"],
  ["rune:iron", "rune"],
] as const;

/** "2026-11-24" → "11-24" */
const md = (d: string): string => d.slice(5);
const T = TIER_RULE, G = DAY_GATES.align, MK = COURSE_MARKS;
/** 「exalt・exalt_greater・exalt_perfect は同じ exalt、regal_perfect は regal、…」 */
const famText = (): string => {
  const ex = ALIGN_FAMILY.filter(([, x]) => x === "exalt").map(([k]) => k);
  const others = ALIGN_FAMILY.filter(([, x]) => x !== "exalt").map(([k, x]) => `${k.includes(":") ? `${k.split(":")[0]}:…` : k} は ${x}`);
  return `${ex.join("・")} は同じ exalt、${others.join("、")}`;
};

/** 紙の行の文 (行の名前 → 文)。表の値は差し込みで、手で書かない */
export const ROW_TEXT = {
  "D-03g": (): string =>
    `- **D-03g お題ごとにフラクチャーできない MOD**: お題によって、(b) のフラクチャー予定 (D-37j の窓) に選べない MOD を持つ。表は \`daily-rows-table.ts\` の \`NO_FRAC_AIMS\` (お題の日 → 選べない MOD と注意書きの日英)。その日の窓ではその MOD の行を出さず、行の並びの上に注意書きを 1 行出す。ほかの MOD とフラクチャー無しは今までどおり。検算 (\`runCost\`) はその MOD を ✦ にした提出を数えない (null = 合わない、D-58)。箱の投稿で選んだ MOD (D-14f、狙いの印 \`noFrac\`) も同じに扱い、判定は \`daily-cost.ts\` の \`noFracOf\` (日付の表が先、無ければ狙いの印)。今ある行 = ${Object.entries(NO_FRAC_AIMS)
      .map(([d, r]) => `${md(d)} (${r.paper.base}) の${r.paper.mod} (${r.mods.map((m) => `\`${m}\``).join("・")}、注意書き「${r.note[0]}」)`)
      .join("・")}。 — 有効 / オーナー 11-24「単純にこのお題では聖別視野に入れたクラフトです的な注意書きから、フラクチャー禁止したいんよねミニオン4」`,
  "D-04": (): string =>
    `- **D-04 段の下限は全部 T${T.floor}**: ハードのお題の MOD (普通の MOD とルーンの MOD。エッセンス・冒涜などクラフトの MOD は段がその物で決まるので動かさない) の段は、投稿 (箱)・週の型 (忍者産)・予定のどこから作った物でも、元の段に関係なく全部「T${T.floor}」(アイテムレベルの中の上から ${T.floor} つ目の段、T${T.floor} 以上の品で達成) に機械が揃える。例: 「T1 ライフ・T3 耐性・T5 攻撃速度」→ 全部 T${T.floor}。ただしスキルのレベル系は今まで通り T${T.skill} (下の太字)。初心者の狙いは D-39b ⑦ (T${T.easy} 以上) のまま。下限は 1 か所 = \`daily-rows-table.ts\` の \`TIER_RULE\` (\`daily-gen.ts\` の \`TIER_FLOOR\` が読む、決まりの版 \`RULES_VER\`)。9:00 の台本 (D-80f) が毎回予定を今の決まりに揃え直してからお題を出す (\`planFix\`、箱の投稿も毎回揃え直す)。T${T.floor} は ${md(T.from)} のお題から (それより前に出たお題・提出・順位は変えない = D-21。${T.before}、記録の紙)。完成の判定・検算はお題に書かれた段を読むだけ。その MOD がアイテムレベルで下限の段を持たない時 (段とアイテムレベル = E-11b) はその下の段、それも無ければ持っている中で一番下の段。**揃える段は狙いと同じ MOD (modId) の段だけから選ぶ** (エンジンの MOD の表が同じ系統の MOD を 1 行にまとめている時 = 麻痺のスタッフの「全てのスペルスキルのレベル」と「全ての雷スペルスキルのレベル」など。同じ modId の段がアイテムレベルの中に無い時だけ行の段全部から。段はエンジンの \`tiersOfMod\`)。忍者の品の見本も、まとめた行で行の id と違う MOD を読んだ時はその modId を持ち (\`sampleReadOf\`、11-29)、お題はその modId の段から組む。段を揃えた時は狙いの字 (ja・en) も揃えた段の物に引き直す。**スキルのレベル系の MOD (系統名 GemLevel) は、普通の MOD で付く一番上の段 (T${T.skill}) を必ず求め、何があっても下げない** (D-04b のエッセンスでも替えない)。忍者の品・予定から作るお題は必ずフル MOD (D-84 の \`fullMods\`・D-04b ②)、箱の投稿のお題は数を問わない (D-14e)。創生の樹の MOD はお題に 1 つまで。判定は 1 か所 = \`daily-gen.ts\` の \`tierFloor\`・\`isSkillLevel\`・\`floorAims\`。**管理画面で直した段は上書き** (オーナー 12-06): ここの段は既定で、管理画面の次のお題の細かい設定 (D-59 の \`--tune\`) で段を直した狙いは、直した段のまま出す (例: スペル +3 だけ T1、耐性だけ T4)。印は狙いの \`tierPin: 1\` で、直した段が既定 (印なしで揃える段) と違う時だけ付き、既定の段に戻すと外れる (触らない狙いは印なし = 今まで通り)。印は出元 (箱の投稿の \`item\` か予定の行) に残り、\`floorAims\` は印のある狙いの段を動かさず字だけ引き直すので、9:00 の組み・\`--redo\`・\`--after\`・\`planCheck\` で組み直しても戻らない。 — 有効 / オーナー 12-06「あとデイリールールだけど、例のT1特例以外基本のティアをT3以上に設定してくれ」(置き換え: 前の D-04 = 全部 T2、ブラック 264 経由)・12-06「デフォでその設定でおｋだけど上書きできるようにして設定」(上書き、ブラック 264 経由)`,
  "D-05": (): string =>
    "- **D-05 曜日で部位を固定**: 曜日ごとに部位のまとまりを決める (下の表)。難しさの順は付けない。曜日と札は `daily-rows-table.ts` の `WEEK_SLOTS`、部位の中身は `daily-gen.ts` の `SLOT_HAS` で `item-classes.ts` から引き (手で並べない)、データにベースが入れば書き足さずに山へ入る (表の右の列は台本がエンジンから引く)。ジュエルは出さない: 水曜はオフハンドだけで札も「オフハンド」(英語 Off-hands)、ノーマルの無いベースは部位なし (`daily-check.ts` の noNormalBase・`daily-gen.ts` の classOfBase。外の正解 = poe2db の Jewels_* の Mods.enable_rarity が magic・rare・unique でノーマル無し)。取った装備・予定・手の辞書・差し替え (D-82) のどれからでもジュエルは山に入らず、投稿は D-20 で落とす。 — 有効 / オーナー 11-04「月曜日は片手武器からランダムに1こ選定みたいなイメージ そしたらこのよう日は参加しようと思う人もいるかな」",
  "D-39g": (): string =>
    `- **D-39g 順位の名前に${MK.mentor.ja}・${MK.apprentice.ja}**: 2 コースの表のサーバーで、順位の表 (D-50、今日と締めた日・タブはコースごと D-50k) の名前のすぐ横に、そのお題での挑戦の順の小さな印を添える = ${Object.values(MK)
      .map((m) => `${m.row === "easy" ? "初心者" : "ハード"}の表で、${m.first === "easy" ? "初心者" : "ハード"}を先に始めてから「${m.button}」で挑んだ人は「${m.ja}」(英語 ${m.en})`)
      .join("、")}。1 つ目のコースの行と、1 コースだけの人には付けない。印はそのお題の行にだけ付き、日をまたいで名前に付け続けるものではない (さりげなく添える)。称号の札 (D-54) とは別の物で、札の前 (名前のすぐ後) に、札より小さく控えめな字 (地なし・細い枠、${Object.values(MK).map((m) => `${m.ja}は${m.look}`).join("・")})。決めるのはサーバー = 同じお題で同じ人のもう片方のコースの行が先に始まっていれば (\`started_at\` が小さい、始める前の諦め D-50c の行は数えない) 順位の行に ${Object.keys(MK).map((k) => `\`mark: "${k}"\``).join(" / ")}。印の表は \`daily-rows-table.ts\` の \`COURSE_MARKS\` (サーバー \`two.ts\` の \`markOf\` と画面 \`DailyName.vue\` の \`mark\` が読む)。 — 有効 / オーナー 11-26「ランキングには名前の横に師範代とつけてあげようせっかくだし。これはハードから初心者へ指南するボタンを押して挑戦した場合のみね、逆に初心者からハードへは見習いとしてランキング載せようか名前の横にずっとつける感じで」`,
  "D-58d": (): string =>
    `- **D-58d 運は「何人目 × 手の系統 × その系統の何回目」で引く = 共通の乱数 (デイリーの回しだけ)**: デイリーの 100 人回し (挑戦の画面・提出・検算・順位から開く木) は、打つ手を 1 回打つごとに (お題の種, 何人目, **手の系統**, **その人がその系統で乱数を引いた何回目**) の新しい列から引く。① 手の系統 = カレンシーの鍵の最初の語 (${famText()}。例は \`daily-rows-table.ts\` の \`ALIGN_FAMILY\` を台本がシミュの \`handFamily\` に通して確かめる)。格・お告げ・狙い・品の MOD の顔ぶれ・箱の名前・道筋は鍵に入れない。② 当たり外れ・どの MOD が付くかはエンジンの引き方のまま (同じ一様の目をその品の候補と重みに当てるだけ、G-06)。格だけ替えた手・顔ぶれの違う品でも、同じ人の同じ回は同じ目から引く。候補と重みが同じなら同じ MOD が付く。③ 何回目は乱数を 1 目でも引いた打ち方だけ数える (打たずに飛ばした手・輪の早送りの周は数えない)。輪・やり直し (S-33g ②) では回が進むので同じ目を使い回さない。系統どうし・回どうし・人どうしは別の列。始めの品と作り直しは「何人目 × 始め」の 1 本の列。④ 鍵に木の形が入らないので、画面の木・提出・検算 (\`--verify\`)・順位から開く木・手分け (S-71i) は同じ打ち方なら同じ数。⑤ 日の門: \`${G.name}\` (${G.from}、日の門の表 I の 1 行。コードの値は \`tree-run-field.ts\` (シミュの持ち物) にあり、表と同じかを台本が見る) からのお題がこの引き方。前の日のお題は前の引き方 (打つ前の品の場 × 打つ手 = \`fieldKeyOf\`) のまま = 締めた日の数を変えない。決めの口はデイリーの \`perBoxOn\` (\`daily-cost.ts\`) が \`luckOfDay\` を呼ぶ形。⑥ シミュ (デイリー以外) の回しの動き・数は変えない (perBox の無い 1 本の列・手分けの "field" = S-05c・S-71i)。作りは \`tree-run-retry.ts\` の \`boxStreams\` の "align" の枝・\`tree-run-field.ts\` の \`alignKeyOf\`。確かめ: 台本 (使い捨て、progress/.align-run.mjs) で同じ木を組み直し・早送りなし・手分けの口で回して人ごとに同じ数、格だけ替えた 2 本の木の平均の差の揺れが前の引き方より小さい (数と経緯は記録の紙 history/daily-2.md)。 — 有効 (0.1.845 で出た) / オーナー 11-29「ならより完璧に乱数を調整してくれ」`,
  "D-101": (titles: readonly { id: string; ja: string; rank: number; ver: number }[]): string =>
    `- **D-101 称号は決まりで、後から足すとさかのぼる**: 称号はリポジトリの \`daily-titles.ts\` の \`TITLES\` に 1 行 = id・名前 (日英)・格・版 (\`ver\`、\`daily_awards\` の title_ver)・条件 (\`daily_results\` の全部を受けて、持つ人と初めて満たした日を返す純粋な関数)。締め (D-59) と、称号の行を足した・変えた時に全部の日から計算し直し、\`daily_awards\` を書き替える (= 足した称号は過去の記録にもさかのぼって付き、消した称号は外さず「昔の称号」(retired) として残す)。条件が今読めるのは日の結果の行 (\`daily-titles.ts\` の \`DayResult\` の欄、facts・\`daily_topics\`・\`daily_tries\` は渡していない。広げるのは称号の中身を決める時 = D-103)。称号の行の条件を直したらその行の \`ver\` を上げる。連続は使わない (D-07)。数えるのはハードの行だけ (初心者コース D-39 は称号に入れない)。今の称号 = ${titles.length ? titles.map((t) => `${t.ja} (\`${t.id}\`、格 ${t.rank}・版 ${t.ver})`).join("・") : "無し (中身はまだ決めない = D-103)"}。 — 有効 / オーナー 11-04「ランキング上位になった称号とかを絶対色々用意した方が良い…ランカーに当たる称号が一番いい」`,
} as const;

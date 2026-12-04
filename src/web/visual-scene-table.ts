/**
 * visual-scene-table.ts — 見た目のずれの見張りの場面と決まりの表 (shared-ui U-87。12-04 デザイン部長、オーナー 12-04「どれも機械的に管理するって目的だからねＡＩ判断じゃなくて」「ア」)。
 * 正はこの表 1 枚。台本 scripts/visual-guard.mjs が読み、○/× は台本が数字で決める (AI が絵を見て通す道は無い)。許しの px もここに書く (変えるのは表の書き換え = 見張りに残る)。
 * 測る物は今ある data-* を指す (新しい data-vg は作らない)。at = その印を持つファイルと印の名前 (台本の --check が、印がファイルから消えたら止める)。
 * import を持たない (台本が node で直に読むため)。
 */

/** 持ち主 (台本の --owner で自分の場面だけ回す) */
export type VgOwner = "design" | "emu" | "simulator" | "daily";

/** 決まりの型 (U-87。⑥ 重なりは誤報が多いので外した) */
export type VgType =
  | 1 // 同じ部品の箱が画面どうしで同じ
  | 2 // 操作の間に動かない (rAF ごとに測った最大のずれ)
  | 3 // 手前に出る (5 点の elementFromPoint が自分か子)
  | 4 // 横のはみ出し 0
  | 5 // 字の切れ 0
  | 7 // 画面の外に出ない
  | 8 // 押せる大きさ (スマホの場面だけ)
  | 9 // 数字が変わっても幅が同じ
  | 10; // JS のエラー 0

export interface VgScene {
  owner: VgOwner;
  ja: string;
  /** 開く道 (台本が ?rec=1 を足す)。{today} = 見本の daily.json の今日のお題の id、{tree} = 見本の木 (オーナーの 12-03 のデイリーの木 r/s0hIXAlm、今日のお題と同じ品) の共有の中身 */
  url: string;
  /** 下ごしらえの名前 (台本の中の手順) */
  prep: "simTree" | "dailyTree" | "simTreeHint";
  /** 測る印 (今ある data-*) の置き場 */
  at: { file: string; has: string };
}

/** 測る幅 (日本語)。最初の 1 週は PC の 2 つ */
export const VG_WIDTHS: ReadonlyArray<readonly [number, number]> = [[1920, 1080], [1280, 720]];

export const VG_SCENES = {
  A: { owner: "simulator", ja: "シミュの木 (見本の木、100 人回しの前・中・後)", url: "/web.html#recipe={tree}", prep: "simTree", at: { file: "src/views/simulator/tree/SimTreePage.vue", has: "data-tree-head" } },
  B: { owner: "daily", ja: "デイリーの木 (見本の daily.json と同じ見本の木を挑戦の始めで返す、100 人回しの前・中・後)", url: "/web.html?page=daily-start&q={today}", prep: "dailyTree", at: { file: "src/views/daily/DailyTreeTabs.vue", has: "data-tree-head" } },
  C: { owner: "design", ja: "A で「割合・費用は目安」に本物のマウスを乗せた所", url: "/web.html#recipe={tree}", prep: "simTreeHint", at: { file: "src/components/ui/DataNote.vue", has: "data-site-note-tip" } },
} as const satisfies Record<string, VgScene>;
export type VgSceneId = keyof typeof VG_SCENES;

export interface VgRule {
  type: VgType;
  ja: string;
  scenes: readonly VgSceneId[];
  /** 測る物 (CSS の選び方。今ある data-* だけ) */
  sel: string;
  /** 許し (px)。これを超えたら × */
  tol: number;
}

/** 決まり (最初の 1 週は 3 つ。オーナー 12-04 に見つけたずれ) */
export const VG_RULES = {
  // ① はオーナー 12-04「シミュの作りとデイリーのUIの上の枠のUIがズレてる」= 高さでなく並び (デイリーの帯が古い並び)。高さは 2 つとも同じだった (874e19b8d で 57.8 / 42.5 px)
  barSame: { type: 1, ja: "A と B で上の帯のボタンの組 (最終チェック・100 人回す・試走) の、上の枠の左端からの x と幅が同じ (前・中・後のそれぞれ)", scenes: ["A", "B"], sel: "[data-tree-head] :is([data-tree-test], [data-tree-run], [data-tree-run-few])", tol: 1 },
  // 測るのは帯の行 (100 人回すを持つ行) のボタンだけ。上のタブの段 (ツリー①②③・写す) は入れない
  runStill: { type: 2, ja: "B の 100 人回しの間、上の帯のボタンの x の最大のずれ", scenes: ["B"], sel: "[data-tree-head] > :has([data-tree-run]) button", tol: 1 },
  hintTop: { type: 3, ja: "C で吹き出し (data-site-note-tip) の 5 点 (真ん中と四隅の 4px 内) が一番上", scenes: ["C"], sel: "[data-tree-head] [data-site-note-tip]", tol: 0 },
} as const satisfies Record<string, VgRule>;

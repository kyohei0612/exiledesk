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
  | 10 // JS のエラー 0 (場面ごと、開いてから測り終わるまで)
  | 11 // 出てはいけない物の数が許し以下 (場面の下ごしらえが済んだ所で数える)
  | 12; // 主な部品 (parts) が見えていて (幅・背 0 でない) 窓の左右の外へ tol px より出ない (12-11、本番 0.1.903 のシミュのベース選び)

export interface VgScene {
  owner: VgOwner;
  ja: string;
  /** 開く道 (台本が ?rec=1 を足す)。{today} = 見本の daily.json の今日のお題の id、{yesterday} = 見本の daily.json の昨日 (締めた日)、{tree} = 見本の木 (オーナーの 12-03 のデイリーの木 r/s0hIXAlm、今日のお題と同じ品) の共有の中身 */
  url: string;
  /** 下ごしらえの名前 (台本の中の手順) */
  prep: "simTree" | "dailyTree" | "simTreeHint" | "plain" | "emuCraft" | "emuRoutes" | "emuUse" | "emuModList" | "emuPhoneHold" | "emuPhonePin" | "simHand" | "simGoalMods" | "simTier" | "simOpen" | "simReport" | "simTabs" | "simSide" | "modeSwitch";
  /** 測る印 (今ある data-*) の置き場 */
  at: { file: string; has: string };
  /** 開いた後に待つ中身の印 (通信の後に出る物。plain の場面だけ) */
  wait?: string;
  /** 測る幅 (無ければ VG_WIDTHS)。3 つ目 = スマホ (タッチ・倍率 2) */
  widths?: ReadonlyArray<readonly [number, number, boolean?]>;
  /** 見るファイル (repo の根からの頭)。持つ場面は、出す前の入口が渡す前の版の release の commit から、このどれかで始まるファイルが変わった時だけ開く (台本の --since。重い場面だけ、ブラック 263 の 12-04 の決め = 人も AI も選ばない) */
  watch?: readonly string[];
}

/** 測る幅 (日本語)。最初の 1 週は PC の 2 つ */
export const VG_WIDTHS: ReadonlyArray<readonly [number, number]> = [[1920, 1080], [1280, 720]];
/** シミュの 4 段の幅 (12-11)。スマホ横 844 は木を作らない (SimTreePage の viewPhone = 見るだけの形) ので、844 はベース選び (U) だけ */
const SIM_STEP_W = [[1280, 720], [1440, 900]] as const;
/** 12-11 の抜け埋め (オーナー「おけすすめて」= ア〜キ): 1 幅だけの場面の幅。背の低い窓は 1280×720 と別の場面にする (組の名前は場面 @ 幅) */
const W1280 = [[1280, 720]] as const;
const LOW = [[1280, 592]] as const; // ブックマークの帯・タスクバーで背が減った窓 (481〜760 の間)
const TINY = [[1280, 460]] as const; // PC の幅で 480 以下 (木の計器は番号だけの形)
const MID = [[1100, 800]] as const; // 1280 未満の PC の窓 (タッチ無し) = スマホの形 vo: を PC で
const PAGE_W = [[1280, 720], [390, 844, true]] as const; // 場面の無かったページ (PC とスマホ縦)
const WITH_PHONE = [[1920, 1080], [1280, 720], [390, 844, true]] as const; // 今の 2 幅 + スマホ縦

export const VG_SCENES = {
  A: { owner: "simulator", ja: "シミュの木 (見本の木、100 人回しの前・中・後)", url: "/web.html#recipe={tree}", prep: "simTree", at: { file: "src/views/simulator/tree/SimTreePage.vue", has: "data-tree-head" } },
  B: { owner: "daily", ja: "デイリーの木 (見本の daily.json と同じ見本の木を挑戦の始めで返す、100 人回しの前・中・後)", url: "/web.html?page=daily-start&q={today}", prep: "dailyTree", at: { file: "src/views/daily/DailyTreeTabs.vue", has: "data-tree-head" } },
  C: { owner: "design", ja: "A で「割合・費用は目安」に本物のマウスを乗せた所", url: "/web.html#recipe={tree}", prep: "simTreeHint", at: { file: "src/components/ui/DataNote.vue", has: "data-site-note-tip" } },
  // D〜G = 操作の画面 (広告の枠を置かない面。オーナー 12-04「ア」= コードが正、WebApp の textPage の外)
  D: { owner: "emu", ja: "ベース選び (まだ選んでいない所)", url: "/web.html?page=base", prep: "plain", widths: WITH_PHONE,at: { file: "src/views/craft-stage/StageBasePage.vue", has: "data-base-page" } },
  E: { owner: "emu", ja: "クラフト台 (ベース選びの「金の指輪ですぐ試す」の後)", url: "/web.html?page=base", prep: "emuCraft", at: { file: "src/views/craft-stage/CraftStage.vue", has: "data-stage-root" } },
  F: { owner: "emu", ja: "スパムシミュレーター (E から棚の「スパムシミュレーター」)", url: "/web.html?page=base", prep: "emuRoutes", widths: WITH_PHONE, at: { file: "src/views/craft-stage/StageRoutesPage.vue", has: "data-routes-page" } },
  G: { owner: "design", ja: "要望・バグを送る", url: "/web.html?page=feedback", prep: "plain", widths: WITH_PHONE,at: { file: "src/web/WebApp.vue", has: "data-feedback-page" } },
  // 2 段目 (12-04 デイリー部長の紙 vg-scenes-daily.md): D-37n 枠からはみ出たボタン・D-50j 一覧の折り方・D-35e2 一言の行の高さ・D-70 スマホは一覧
  H: { owner: "daily", ja: "デイリーの一覧 (今週のお題・昨日のお題・遊び方)", url: "/web.html?page=daily", prep: "plain", wait: "[data-daily-page] [data-daily-start], [data-daily-slot]", at: { file: "src/views/daily/DailyPage.vue", has: "data-daily-page" } },
  I: { owner: "daily", ja: "締めた日 (見本の昨日、作った一言 2 行入り) のお題と順位の表", url: "/web.html?page=daily&q={yesterday}", prep: "plain", at: { file: "src/views/daily/DailyRank.vue", has: "data-daily-rank-row" } },
  J: { owner: "daily", ja: "スマホ 390 のデイリーの一覧", url: "/web.html?page=daily", prep: "plain", wait: "[data-daily-page] [data-daily-start], [data-daily-slot]", widths: [[390, 844, true]], at: { file: "src/views/daily/DailyPage.vue", has: "data-daily-page" } },
  // 2 段目 エミュ (12-04 エミュ部長の紙 vg-scenes-emu.md。下ごしらえは scripts/visual-guard-emu.mjs、押すのは本物のマウス)
  K: { owner: "emu", ja: "クラフト台で金の指輪に錬金を打った後 (E の後に棚の錬金を持ち、カードを押す)", url: "/web.html?page=base", prep: "emuUse", at: { file: "src/views/craft-stage/CraftStage.vue", has: "data-stage-well" } },
  L: { owner: "emu", ja: "K の後に「MOD 一覧」で開く MOD 一覧の窓", url: "/web.html?page=base", prep: "emuModList", at: { file: "src/views/craft-stage/CraftStage.vue", has: 'data-rec="mod-list-open"' } },
  M: { owner: "emu", ja: "スマホ 390: クラフト台で暗黙を ▼ で一番下 (6%) まで下げ、錬金を持った所 (下の帯)", url: "/web.html?page=base", prep: "emuPhoneHold", widths: [[390, 844, true]], at: { file: "src/views/craft-stage/StagePhoneBar.vue", has: "data-bottom-bar" } },
  N: { owner: "emu", ja: "スマホ 390: M の後に棚の 200px 上まで下へ送った所 (上に止まるカード)", url: "/web.html?page=base", prep: "emuPhonePin", widths: [[390, 844, true]], at: { file: "src/views/craft-stage/CraftStage.vue", has: "data-item-pin" } },
  // 2 段目 シミュ (12-04 シミュ部長の紙 vg-scenes-sim.md。紙の L・N・P をエミュの K〜N とぶつからない Q・R・S に。紙の K 完成形の札・O 結果のまとめは A に決まりを掛ける)。押すのは本物のマウス、回さない。窓ごとに木を開き直して重い (1 つ約 50 秒) ので watch = シミュの画面が変わった版だけ
  Q: { owner: "simulator", ja: "シミュの木の手の窓 (A の木で最初の手の札を押す)", url: "/web.html#recipe={tree}", prep: "simHand", watch: ["src/views/simulator/"], at: { file: "src/views/simulator/tree/TreeHandPage.vue", has: 'rec="tree-hand"' } },
  R: { owner: "simulator", ja: "完成形の設定 2 完成の MOD (A の木で上の流れの帯の「2」)", url: "/web.html#recipe={tree}", prep: "simGoalMods", watch: ["src/views/simulator/"], at: { file: "src/views/simulator/tree/TreeGoalPage.vue", has: 'rec="tree-goal"' } },
  S: { owner: "simulator", ja: "ティア調整の窓 (A の木で完成形の札の「ティア調整」)", url: "/web.html#recipe={tree}", prep: "simTier", watch: ["src/views/simulator/"], at: { file: "src/views/simulator/tree/TreeTierBulk.vue", has: "data-tree-tier-bulk" } },
  // 人が書く記事のページ (post.md P-02・P-91、12-05 デザイン部長): 操作の画面なので広告の枠を置かない。名前が無い端末では名前の窓、ある端末では自分の記事の一覧
  T: { owner: "design", ja: "人が書く記事のページ ?page=post (名前の窓か自分の記事の一覧)", url: "/web.html?page=post", prep: "plain", wait: "[data-post-nick], [data-post-list]", at: { file: "src/views/post/PostList.vue", has: "data-post-list" } },
  // シミュの 4 段 (12-11 デザイン部長、ブラック 269)。本番 0.1.903 で木の板を広く (treeRoom) の縦の flex がベース選び (?page=sim-base) にも掛かり、タブと一覧が窓の右の外へ出たのを
  // 場面が無く × 0 で通した。watch は付けない (崩れの元 src/styles/tree-forge-b.css はシミュの画面のファイルの外 = 付けると飛んでいた)
  U: { owner: "simulator", ja: "シミュのベース選び ?page=sim-base (白紙の完成形の設定 1)", url: "/web.html?page=sim-base", prep: "plain", wait: "[data-rec=tree-goal] [data-tree-base-pick]", widths: [...SIM_STEP_W, [844, 390, true]], at: { file: "src/views/simulator/tree/TreeBasePick.vue", has: "data-tree-base-pick" } },
  V: { owner: "simulator", ja: "シミュの完成の MOD (見本の木で流れの帯の「2」)", url: "/web.html#recipe={tree}", prep: "simGoalMods", widths: SIM_STEP_W, at: { file: "src/views/simulator/tree/TreeGoalPage.vue", has: "data-tree-goal-steps" } },
  W: { owner: "simulator", ja: "シミュのツリー (見本の木を開いただけ、回さない)", url: "/web.html#recipe={tree}", prep: "simOpen", widths: SIM_STEP_W, at: { file: "src/views/simulator/tree/SimTreePage.vue", has: "data-tree-room" } },
  X: { owner: "simulator", ja: "シミュの結果 (見本の木を 100 人回した後のまとめ)", url: "/web.html#recipe={tree}", prep: "simReport", widths: SIM_STEP_W, at: { file: "src/views/simulator/tree/TreeRunReport.vue", has: "data-tree-run-report" } },
  // 12-11 の抜け埋め (オーナー「おけすすめて」、ブラック 269 の案 ア〜キ。照らし合わせ = 共有の紙 visual-guard-coverage.md)。watch は付けない
  // イ 英語 (?lang=en、U-60。英語の字は長く崩れやすいのに 0 場面だった)
  enD: { owner: "emu", ja: "英語のエミュのベース選び", url: "/web.html?page=base&lang=en", prep: "plain", widths: W1280, at: { file: "src/views/craft-stage/StageBasePage.vue", has: "data-base-page" } },
  enU: { owner: "simulator", ja: "英語のシミュのベース選び", url: "/web.html?page=sim-base&lang=en", prep: "plain", wait: "[data-rec=tree-goal] [data-tree-base-pick]", widths: W1280, at: { file: "src/views/simulator/tree/TreeBasePick.vue", has: "data-tree-base-pick" } },
  enG: { owner: "design", ja: "英語の要望・バグを送る", url: "/web.html?page=feedback&lang=en", prep: "plain", widths: W1280, at: { file: "src/web/WebApp.vue", has: "data-feedback-page" } },
  enH: { owner: "daily", ja: "英語のデイリーの一覧", url: "/web.html?page=daily&lang=en", prep: "plain", wait: "[data-daily-page] [data-daily-start], [data-daily-slot]", widths: W1280, at: { file: "src/views/daily/DailyPage.vue", has: "data-daily-page" } },
  // ウ 背の低い窓 (0.1.903 の崩れも高さで効く CSS だった)
  lowU: { owner: "simulator", ja: "背の低い窓 1280×592 のシミュのベース選び", url: "/web.html?page=sim-base", prep: "plain", wait: "[data-rec=tree-goal] [data-tree-base-pick]", widths: LOW, at: { file: "src/views/simulator/tree/TreeBasePick.vue", has: "data-tree-base-pick" } },
  lowW: { owner: "simulator", ja: "背の低い窓 1280×592 のシミュのツリー", url: "/web.html#recipe={tree}", prep: "simOpen", widths: LOW, at: { file: "src/views/simulator/tree/SimTreePage.vue", has: "data-tree-room" } },
  lowE: { owner: "emu", ja: "背の低い窓 1280×592 のクラフト台", url: "/web.html?page=base", prep: "emuCraft", widths: LOW, at: { file: "src/views/craft-stage/CraftStage.vue", has: "data-stage-root" } },
  tinyW: { owner: "simulator", ja: "背の低い窓 1280×460 (480 以下) のシミュのツリー", url: "/web.html#recipe={tree}", prep: "simOpen", widths: TINY, at: { file: "src/views/simulator/tree/SimTreePage.vue", has: "data-tree-room" } },
  // エ 1280 未満の PC の窓 (タッチ無し、スマホの形 vo: を PC で)
  midU: { owner: "simulator", ja: "1100×800 の PC の窓のシミュのベース選び", url: "/web.html?page=sim-base", prep: "plain", wait: "[data-rec=tree-goal] [data-tree-base-pick]", widths: MID, at: { file: "src/views/simulator/tree/TreeBasePick.vue", has: "data-tree-base-pick" } },
  midD: { owner: "emu", ja: "1100×800 の PC の窓のエミュのベース選び", url: "/web.html?page=base", prep: "plain", widths: MID, at: { file: "src/views/craft-stage/StageBasePage.vue", has: "data-base-page" } },
  midE: { owner: "emu", ja: "1100×800 の PC の窓のクラフト台", url: "/web.html?page=base", prep: "emuCraft", widths: MID, at: { file: "src/views/craft-stage/CraftStage.vue", has: "data-stage-root" } },
  // オ 場面の無かったページ (PC とスマホ縦)。記事は書く画面 (名前は見張りが入れる、記事を読む &id= は本番のサーバーの中身が要るので外す)
  guide: { owner: "design", ja: "使い方・コツ ?page=guide (コースの一覧)", url: "/web.html?page=guide", prep: "plain", wait: "[data-courses]", widths: PAGE_W, at: { file: "src/views/tutorial/StageCourses.vue", has: "data-courses" } },
  recipes: { owner: "simulator", ja: "シミュのレシピ ?page=recipes", url: "/web.html?page=recipes", prep: "plain", wait: "[data-recipes-page]", widths: PAGE_W, at: { file: "src/views/simulator/StageRecipesPage.vue", has: "data-recipes-page" } },
  skins: { owner: "design", ja: "コスメティック ?page=skins", url: "/web.html?page=skins", prep: "plain", wait: "[data-skins-list]", widths: PAGE_W, at: { file: "src/views/skins/SkinsPage.vue", has: "data-skins-list" } },
  postEd: { owner: "design", ja: "記事を書く ?page=post&new=1", url: "/web.html?page=post&new=1", prep: "plain", wait: "[data-post-editor]", widths: PAGE_W, at: { file: "src/views/post/PostEditor.vue", has: "data-post-editor" } },
  // キ 操作の後 (タブの写す・切り替え・名前の欄 / 右の列の閉じて開く / エミュ → シミュの切り替え)
  tabW: { owner: "simulator", ja: "シミュの木でタブを写して足し、1 つ目へ切り替えて名前の欄を開いた所", url: "/web.html#recipe={tree}", prep: "simTabs", widths: W1280, at: { file: "src/views/simulator/tree/TreeTabs.vue", has: "data-tree-tab-name-input" } },
  sideW: { owner: "simulator", ja: "シミュの木で右の列を閉じて開き直した所 (狭い窓は木の上の引き出し)", url: "/web.html#recipe={tree}", prep: "simSide", widths: W1280, at: { file: "src/views/simulator/tree/SimTreePage.vue", has: "data-tree-side-toggle" } },
  modeE: { owner: "design", ja: "クラフト台からエミュ ⇄ シミュの切り替えでシミュへ移った所", url: "/web.html?page=base", prep: "modeSwitch", wait: "[data-tree-base-pick], [data-tree-head]", widths: W1280, at: { file: "src/components/for-share/ModeTabs.vue", has: "data-mode-tab" } },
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
  /** 2 つ目の選び方 (型 ① 場面 1 つ = 切れを見る欄、⑨ = 動いてはいけない横の組、⑦ = 窓の中のボタン) */
  sub?: string;
  /** 型 ④: 頁と、sel の箱の中の物が箱の左右から出る px (中で送る箱の中は除く) */
  inner?: boolean;
  /** 型 ⑤: sel の中の、字を直に持ち横を切っている物を全部見る (無ければ sel の物そのもの) */
  deep?: boolean;
  /** 型 ⑤: 越えた px が tol を超えた物だけ数える (「…」で切る作りは除く)。無ければ tol は数 */
  px?: boolean;
  /** 型 ⑦: 頁を送った所で sel が CSS の top に止まっている (上端 − top) */
  pin?: boolean;
  /** 型 ⑦: 窓を開くボタン (木の場面は 100 人回しの後に押せるまで待って押す) */
  open?: string;
  /** 型 ⑫: 主な部品の印 (1 つずつ。見えている物が 1 つも無い・窓の左右の外へ出た物があれば ×) */
  parts?: readonly string[];
  /** 型 ⑨: 測る間 (ms、既定 4500) */
  ms?: number;
}

/** 決まり (最初の 1 週は 3 つ。オーナー 12-04 に見つけたずれ) */
export const VG_RULES = {
  // ① はオーナー 12-04「シミュの作りとデイリーのUIの上の枠のUIがズレてる」= 高さでなく並び (デイリーの帯が古い並び)。高さは 2 つとも同じだった (874e19b8d で 57.8 / 42.5 px)
  barSame: { type: 1, ja: "A と B で上の帯のボタンの組 (最終チェック・100 人回す・試走) の、上の枠の左端からの x と幅が同じ (前・中・後のそれぞれ)", scenes: ["A", "B"], sel: "[data-tree-head] :is([data-tree-test], [data-tree-run], [data-tree-run-few])", tol: 1 },
  // 測るのは帯の行 (100 人回すを持つ行) のボタンだけ。上のタブの段 (ツリー①②③・写す) は入れない
  runStill: { type: 2, ja: "B の 100 人回しの間、上の帯のボタンの x の最大のずれ", scenes: ["B"], sel: "[data-tree-head] > :has([data-tree-run]) button", tol: 1 },
  // 12-04 見張りの試しで見つけた (直した後の版でも 79 px)。デイリー部長が 474a4f5bc で直した (D-40c ⑥)
  copyStill: { type: 2, ja: "B の 100 人回しの間、タブの段 (タブ・＋・写す) の x の最大のずれ", scenes: ["B"], sel: "[data-forge-tabs] > button, [data-forge-copy]", tol: 1 },
  hintTop: { type: 3, ja: "C で吹き出し (data-site-note-tip) の 5 点 (真ん中と四隅の 4px 内) が一番上", scenes: ["C"], sel: "[data-tree-head] [data-site-note-tip]", tol: 0 },
  // オーナー 12-04「ア」(ブラック 263): 操作の画面 (クラフト台・ベース選び・スパムシミュ・要望・シミュとデイリーの木) に広告の枠を置かない。
  // 本番は審査まで枠そのものを出さない (ADS_LIVE = false) ので、効くのは開発版 (枠の場所を出す版) で回した時
  noAd: { type: 11, ja: "操作の画面 (A・B・D〜G・K〜N・T) に広告の枠 (data-ad-slot) が 0 個", scenes: ["A", "B", "D", "E", "F", "G", "K", "L", "M", "N", "T"], sel: "[data-ad-slot]", tol: 0 },
  // 2 段目 デイリー (12-04 デイリー部長の紙)。B は場面を足さず決まりを 2 つ (時計は回す前、提出の窓は回した後)
  dailyListFit: { type: 4, ja: "デイリーの一覧・お題の頁に横のはみ出しが無い (html と [data-daily-page] の scrollWidth − 見える幅)", scenes: ["H", "I", "J", "enH"], sel: "[data-daily-page]", tol: 0 },
  dailyBtnText: { type: 5, ja: "デイリーの頁の枠付きボタンの字が枠の内側 (scrollWidth/Height ≤ client + 1、D-37n)", scenes: ["H", "I", "J"], sel: "[data-daily-page] button:not([data-daily-rank-open]), [data-daily-page] a.g-btn", tol: 0 },
  // オーナー 12-04「なぜかプレフィックスとサフィックス逆転してる」(デイリーの完成形のカードがサフィ → プレの順だった。D-37e、1017e629f でシミュの完成形と同じ 全部プレ → 全部サフィ)。デイリー部長の紙 vg-scenes-daily.md。
  // 今の見本の昨日のお題 (矢筒) は狙いに説明文の表に無いエッセンスがあり、直す前の並べ方でもプレ → サフィに分かれるので直す前でも 0 (効くのは見本のお題を説明文の順でサフィが先に来る品 = 手袋などにした時。見本の差し替えは形の控えの書き直し = G-48 の印が要る)
  dailyCardPS: { type: 11, ja: "I のお題の完成形のカードでサフィの行より後ろにあるプレの行が 0 個 (D-37e)", scenes: ["I"], sel: "[data-daily-aim-card] [data-stage-card] [data-card-mod]:has(> span.text-stage-suffix) ~ [data-card-mod]:has(> span.text-stage-prefix)", tol: 0 },
  rankRowSame: { type: 1, ja: "I の順位の行の高さが全部同じ (最大 − 最小)・行の中のはみ出し 0・数の欄の切れ 0 (D-35e2)", scenes: ["I"], sel: "[data-daily-rank-row]", sub: "[data-daily-rank-row] .daily-num", tol: 1 },
  clockWidth: { type: 9, ja: "B の残り時間の数の幅が 4.5 秒 (3 通り以上の数) の間で変わらない・右の組 (これで提出・諦める・費用) が横に動かない", scenes: ["B"], sel: "[data-daily-time] [role=timer]", sub: "[data-daily-acts] button, [data-daily-cost]", ms: 4500, tol: 1 },
  submitAsk: { type: 7, ja: "B の提出の確かめの窓が画面の中・やめる / 提出するが一番上で字が切れず窓の内側 (D-35c)", scenes: ["B"], sel: "[data-daily-submit-ask]", sub: "[data-daily-submit-ok], [data-daily-submit-cancel]", open: "[data-daily-submit]", tol: 0 },
  dailyTap: { type: 8, ja: "J の頁のボタン・タブの幅と背の小さい方が 24 px 以上 (WCAG 2.2 の最小の的)", scenes: ["J"], sel: "[data-daily-page] button, [data-daily-page] a.g-btn, [data-daily-page] [role=tab]", tol: 24 },
  // 2 段目 エミュ (12-04 エミュ部長の紙)
  useStill: { type: 2, ja: "K の錬金を持って打つ間、棚・カード・スパムシミュの札の x と y が動かない (オーナー 10-04「上に出すと持っているカレンシーがずれる」)", scenes: ["K"], sel: "[data-shelf-root], [data-stage-card], [data-routes-open]", tol: 1 },
  stageNoSpill: { type: 4, ja: "K の打った後のクラフト台に横のはみ出しが無い (M-72)", scenes: ["K"], sel: "[data-stage-root]", tol: 0 },
  stageNoClip: { type: 5, ja: "K の打った後のクラフト台で字が切れない (line-clamp は除く)", scenes: ["K"], sel: "[data-stage-root]", deep: true, tol: 0 },
  listInView: { type: 7, ja: "L の MOD 一覧の窓が画面の外に出ない (10-11「後ろの窓の 75%」)", scenes: ["L"], sel: "[role=dialog][data-rec=mod-list]", tol: 0 },
  listNoSpill: { type: 4, ja: "L の MOD 一覧の窓の中の物が窓の左右から出ない (中で送る箱の中は除く)", scenes: ["L"], sel: "[role=dialog][data-rec=mod-list]", inner: true, tol: 1 },
  listNoClip: { type: 5, ja: "L の MOD 一覧の窓で字が切れない", scenes: ["L"], sel: "[role=dialog][data-rec=mod-list]", deep: true, tol: 0 },
  routesNoSpill: { type: 4, ja: "F のスパムシミュに横のはみ出しが無い (頁と面の中)", scenes: ["F"], sel: "[data-routes-page]", inner: true, tol: 1 },
  routesNoClip: { type: 5, ja: "F のスパムシミュで字が切れない", scenes: ["F"], sel: "[data-routes-page]", deep: true, tol: 0 },
  phoneBarTap: { type: 8, ja: "M の下の帯のボタン (説明・使う・×) の幅と背の小さい方が 32 px 以上 (M-70「大きめの ×」)", scenes: ["M"], sel: "[data-bottom-bar] button", tol: 32 },
  phoneBarInView: { type: 7, ja: "M の下の帯が画面の外に出ない", scenes: ["M"], sel: "[data-bottom-bar]", tol: 0 },
  phonePinTop: { type: 7, ja: "N の棚まで下へ送るとカードが上に止まる (M-72・M-72b)", scenes: ["N"], sel: "[data-item-pin]", pin: true, tol: 1 },
  phoneNoSpill: { type: 4, ja: "M・N のスマホのクラフト台に横のはみ出しが無い (M-72「横スクロールは無しで目一杯」)", scenes: ["M", "N"], sel: "[data-stage-root]", tol: 0 },
  emuNoErr: { type: 10, ja: "エミュの場面で JS のエラー 0", scenes: ["D", "E", "F", "K", "L", "M", "N"], sel: "", tol: 0 },
  // 12-04 エミュ部長の知らせ: スマホ 390 で暗黙「…8%増加する」の「る」に ▼▲ が重なった (字体が後から読み込まれ、縮める枠 v-fit-text が測り直さなかった。fit-text.ts で直した)。
  // 縮める枠 (data-fit-off="") の字が枠を越えれば隣の ▼▲ に乗るので、⑤ で枠を越えた数を見る
  cardFit: { type: 5, ja: "E・K・M のカードの縮める文 (v-fit-text) が枠の内側 (暗黙の文が ▼▲ に乗らない、U-42)", scenes: ["E", "K", "M"], sel: '[data-stage-card] [data-fit-off=""]', tol: 0 },
  // 2 段目 シミュ (12-04 シミュ部長の紙)。A は回す前に完成形の札 (紙の K)、回した後に結果のまとめ (紙の O) を測る。R は窓でなく頁なので ⑦ を掛けない
  simWinIn: { type: 7, ja: "Q 手の窓・S ティア調整・A の回した後の結果のまとめが画面の外へ出ない", scenes: ["Q", "S", "A"], sel: "[data-rec=tree-hand], [data-tree-tier-bulk], [data-tree-run-report]", tol: 0 },
  simSpill: { type: 4, ja: "A 完成形の札 (11-17 の札の右欠け)・Q・R・S の中の見える物が根の左右から出ない・頁の横のはみ出し 0", scenes: ["A", "Q", "R", "S"], sel: "[data-tree-goal], [data-rec=tree-hand], [data-rec=tree-goal], [data-tree-run-report], [data-tree-tier-bulk]", inner: true, tol: 1 },
  // tol 2 px: R の「×」のボタン 6 個が縦に 2 px 越える (両幅とも同じ、字の上下の余白と読んでいる = シミュ部長の残り)
  simClip: { type: 5, ja: "同じ根の中のボタンの中身が枠の内側を 2 px より越えない (「…」で切る作りは除く)", scenes: ["A", "Q", "R", "S"], sel: ":is([data-tree-goal], [data-rec=tree-hand], [data-rec=tree-goal], [data-tree-run-report], [data-tree-tier-bulk]) :is(button, a.g-btn, [role=tab])", px: true, tol: 2 },
  simNoErr: { type: 10, ja: "シミュの場面 (A は回しまで・Q・R・S・U〜X) で JS のエラー 0", scenes: ["A", "Q", "R", "S", "U", "V", "W", "X"], sel: "", tol: 0 },
  // 型 ⑫ (12-11): 主な部品が見えていて窓の左右の外へ出ない。0.1.903 のベース選びはタブ (data-mode-tabs)・流れの帯・一覧が窓の右の外 (1440 で x 1426〜)、頁の横のはみ出し (④) は 0 だった
  simBaseIn: { type: 12, ja: "U のベース選びのタブの帯・流れの帯・上の行・ベースの一覧が見えていて窓の左右の外へ出ない", scenes: ["U"], sel: "", parts: ["[data-mode-tabs]", "[data-tree-goal-steps]", "[data-tree-base-pick]", "[data-rec=tree-goal] [data-base-group-head]"], tol: 1 },
  simModsIn: { type: 12, ja: "V の完成の MOD のタブの帯・流れの帯・頁が見えていて窓の左右の外へ出ない", scenes: ["V"], sel: "", parts: ["[data-mode-tabs]", "[data-tree-goal-steps]", "[data-rec=tree-goal]"], tol: 1 },
  simTreeIn: { type: 12, ja: "W のツリーの上の帯・タブ・左の区画・木の板が見えていて窓の左右の外へ出ない", scenes: ["W"], sel: "", parts: ["[data-tree-head]", "[data-tree-tabs]", "[data-tree-main]", "[data-tree-row]"], tol: 1 },
  simReportIn: { type: 12, ja: "X の結果のまとめ・上の帯・タブが見えていて窓の左右の外へ出ない", scenes: ["X"], sel: "", parts: ["[data-tree-run-report]", "[data-tree-head]", "[data-tree-tabs]"], tol: 1 },
  // 12-11 の抜け埋め (ア〜キ)。ア = 全部の場面でサイトの上の帯 (header) と中身の入れ物 (main) が見えていて窓の左右の外へ出ない (測るだけ、秒 0)
  siteIn: { type: 12, ja: "全部の場面でサイトの上の帯と中身の入れ物 (main) が見えていて窓の左右の外へ出ない", scenes: ["A", "B", "C", "D", "E", "F", "G", "H", "I", "J", "K", "L", "M", "N", "Q", "R", "S", "T", "U", "V", "W", "X", "enD", "enU", "enG", "enH", "lowU", "lowW", "lowE", "tinyW", "midU", "midD", "midE", "guide", "recipes", "skins", "postEd", "tabW", "sideW", "modeE"], sel: "", parts: ["[data-rec-part=header]", "main"], tol: 1 },
  simBaseMore: { type: 12, ja: "英語・背の低い窓・1100 の窓のシミュのベース選びのタブの帯・流れの帯・上の行・一覧が窓の中", scenes: ["enU", "lowU", "midU"], sel: "", parts: ["[data-mode-tabs]", "[data-tree-goal-steps]", "[data-tree-base-pick]", "[data-rec=tree-goal] [data-base-group-head]"], tol: 1 },
  simTreeMore: { type: 12, ja: "背の低い窓 (592・460) のシミュのツリーの上の帯・タブ・左の区画・木の板が窓の中", scenes: ["lowW", "tinyW"], sel: "", parts: ["[data-tree-head]", "[data-tree-tabs]", "[data-tree-main]", "[data-tree-row]"], tol: 1 },
  baseIn: { type: 12, ja: "エミュのベース選び (D・英語・1100 の窓) の頁とタブの帯が窓の中", scenes: ["D", "enD", "midD"], sel: "", parts: ["[data-base-page]", "[data-mode-tabs]"], tol: 1 },
  stageIn: { type: 12, ja: "クラフト台 (E・K・背の低い窓・1100 の窓) の台・棚・カードが窓の中", scenes: ["E", "K", "lowE", "midE"], sel: "", parts: ["[data-stage-root]", "[data-shelf-root]", "[data-stage-card]"], tol: 1 },
  feedbackIn: { type: 12, ja: "要望の頁 (G・英語) が窓の中", scenes: ["G", "enG"], sel: "", parts: ["[data-feedback-page]"], tol: 1 },
  pageRootIn: { type: 12, ja: "場面の無かったページの中身 (使い方のコース一覧・レシピ・コスメティックの一覧・記事を書く) が窓の中", scenes: ["guide", "recipes", "skins", "postEd"], sel: "", parts: ["main :is([data-courses], [data-recipes-page], [data-skins-list], [data-post-editor])"], tol: 1 },
  pageSpill: { type: 4, ja: "英語・1100 の窓・場面の無かったページの頁に横のはみ出しが無い", scenes: ["enD", "enU", "enG", "midU", "midD", "midE", "guide", "recipes", "skins", "postEd"], sel: "html", tol: 0 },
  tabIn: { type: 12, ja: "タブを写して切り替え、名前の欄を開いた所で上の帯・タブ・名前の欄・木の板が窓の中", scenes: ["tabW"], sel: "", parts: ["[data-tree-head]", "[data-tree-tabs]", "[data-tree-tab-name-input]", "[data-tree-row]"], tol: 1 },
  sideIn: { type: 12, ja: "右の列を閉じて開き直した所で右の列・上の帯・木の板が窓の中", scenes: ["sideW"], sel: "", parts: ["[data-tree-side]", "[data-tree-head]", "[data-tree-row]"], tol: 1 },
  modeIn: { type: 12, ja: "エミュ → シミュの切り替えの後にタブの帯とシミュの頁が窓の中", scenes: ["modeE"], sel: "", parts: ["[data-mode-tabs]", "[data-tree-page]"], tol: 1 },
  moreNoErr: { type: 10, ja: "12-11 に足した場面で JS のエラー 0", scenes: ["enD", "enU", "enG", "enH", "lowU", "lowW", "lowE", "tinyW", "midU", "midD", "midE", "guide", "recipes", "skins", "postEd", "tabW", "sideW", "modeE"], sel: "", tol: 0 },
} as const satisfies Record<string, VgRule>;

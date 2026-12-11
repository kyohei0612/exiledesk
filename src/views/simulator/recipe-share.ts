/**
 * recipe-share.ts — クラフトの道 (ツリー) のレシピを URL で渡す・URL から開く (2026-10-18 オーナー「ファイルじゃなくて URL から始めるようにする予定、シェア機能」)。
 * 木を縮めて URL の # に全部乗せる。# はサーバーに送られないので、サーバーも KV も使わない (エミュレーターの共有 share.ts と同じ形)。
 * 開いた人はクラフトの道で開く (一覧へは足さない、保存は人が押した時だけ = S-100c)。旧シミュレーターのレシピ (v 1) は工程ページと一緒に 10-22 に消した
 */
import { nextTick, ref } from "vue";
import { SIM_LOCKED } from "../../state/craft-stage";
import { packJson, unpackJson } from "../../services/craft-stage/share";
import { isTauriRuntime } from "../../utils/isTauriRuntime";
import { logRecord } from "../../utils/log-record";
import type { TreeDoc } from "../../services/simulator/tree/tree-model";
import { migrateTreeDoc } from "../../services/simulator/tree/tree-migrate";
import { recipeOf } from "../../services/simulator/tree/tree-frame";
import { craftStage } from "../../state/craft-stage";
import { addTreeRecipe, removeTreeRecipe, sameTree, setCurrentTreeRecipe, treeRecipes } from "../../state/simulator/tree-recipes";
import { DEV_BUILD, flag } from "../../web/release-flags";
import { treeLoading } from "./tree/use-tree-open";
import { recipeCardOf } from "./recipe-card";
import { DEV_RECIPES } from "./dev-recipes";
import { useTree } from "./tree/use-tree";
import { forgetResume, markOpened } from "./tree/tree-save";
import { openTreePage } from "../../web/page";
import { setMapFold } from "./phone/map-fold";
import { tr } from "../../i18n/lang";
import { simAct } from "../../web/track";
import { RECIPE_UNREADABLE, recipeOpenFailed } from "../../state/for-share/sim-links";

/** URL の # の頭 */
const RECIPE_SHARE_PREFIX = "#recipe=";
/** ツリーのレシピ (2026-10-21、クラフトの道): v = 2、n = 名前、t = 木 (TreeDoc) */
type PackedTree = { v: 2; n: string; t: TreeDoc };

/** ツリーのレシピの code (#recipe= の後ろ)。打ち方 (v1、S-104) + 例のアイテム (v2、S-200 ⑦)。開く側は v1・v2 も前の木も migrateTreeDoc で読む */
export async function treeCodeOf(r: { name: string; tree: TreeDoc }, max = DRAFT_CODE_MAX): Promise<string> {
  const t = recipeOf(craftStage.data.value, r.tree);
  const code = await packJson({ v: 2, n: r.name, t } satisfies PackedTree);
  if (code.length <= max || !t.built) return code;
  // 組み上がった木の写し (S-104b) を入れて上限に届く時は、写し無し (開く人が組み直す) にする。
  // 写し無しは同じ形から写しを外すだけ (recipeOf の写し無しと同じ物)。前は recipeOf をもう 1 回呼び、大きな木は例のアイテムを 2 回作っていた (11-28 sim-load 案 5)
  const { built: _built, ...bare } = t;
  return packJson({ v: 2, n: r.name, t: bare } satisfies PackedTree);
}
/** 作りかけの木の控え (要望に添える物、use-tree-draft) で写しを入れる上限。共有の上限を上げた時 (11-27) も控えは前の大きさのまま */
const DRAFT_CODE_MAX = 16_500;
/** 短い URL に乗せる code の字数の上限 = 受け口の code の上限 (server/web/recipe-share.js の CODE_MAX 200,000 字、11-27 オーナー「ア」。前は 16,000 字で、要望 ed480590 の 209 箱の木が断られていた) */
const SHORT_CODE_MAX = 200_000;
/** 短い URL を作れなかった時、長い URL がこれより長ければ知らせる (Discord の 1 回の字数の上限 2,000 字。recipe B4) */
const LONG_URL_OK = 2_000;
/** ツリーのレシピの URL (#recipe= の頭は同じ。開くと読む側が v で見分ける) */
export async function treeShareUrl(r: { name: string; tree: TreeDoc }): Promise<string> {
  const code = await treeCodeOf(r, SHORT_CODE_MAX);
  const base = isTauriRuntime() ? "https://exiledesk.com/" : `${location.origin}${location.pathname}`;
  return `${base}${RECIPE_SHARE_PREFIX}${code}`;
}

/** 短い URL の受け口 (サーバー 5 の server/web/recipe-share.js、10-26 夜オーナー OK)。アプリでも本番の住所 (本番の短い URL は本番でしか作らない。開発版は dev 1440 の預かりだけ = S-103b・Y-70b) */
const SHORT_HOST = "https://exiledesk.com";
/**
 * (recipe B1) レシピの短い URL (https://exiledesk.com/r/<id>)。#recipe= の後ろの code をそのまま POST /r/new に送り { id } を受ける。
 * 届かない・400 (形が違う・長すぎ)・429 (混んでいる) の時は今の長い URL (共有メモ recipe-short-url-api.md)
 */
export async function treeShortUrl(r: { name: string; tree: TreeDoc }): Promise<string> {
  const long = await treeShareUrl(r);
  const code = long.slice(long.indexOf(RECIPE_SHARE_PREFIX) + RECIPE_SHARE_PREFIX.length);
  // 開発版の作りは本番の短い URL を作らない (本番へ飛び、本番に無い手から先を読めず止まる。S-103b、10-29 深夜オーナー「URLから開いたらなんかそこでとまってた」)。
  // dev 1440 (vite serve) は開発サーバーが預かる短い URL (今の origin の /r/d-…、Y-70b、11-23 オーナー「てか開発版でもURL短くできんのかね」→ 案ア)。1461 などは長い URL
  if (DEV_BUILD && !isTauriRuntime()) {
    if (!import.meta.env.DEV) return long;
    try {
      const res = await fetch("/r/dev-new", { method: "POST", body: code });
      const id = res.ok ? ((await res.json()) as { id?: unknown }).id : null;
      return typeof id === "string" && /^d-[0-9a-f]{10}$/.test(id) ? `${location.origin}/r/${id}` : long;
    } catch { return long; }
  }
  try {
    // カード絵の値も一緒に (JSON { code, card }、スイッチ recipeCard。閉じている間はただの code)
    let card: ReturnType<typeof recipeCardOf> | null = null;
    try { card = recipeCardOf(r.tree); } catch { card = null; }
    const res = await fetch(`${SHORT_HOST}/r/new`, { method: "POST", body: card ? JSON.stringify({ code, card }) : code }); // ヘッダーは付けない (サーバーは本文の頭の { で見分ける。付けると別の住所からは事前の問い合わせが要る)
    if (!res.ok) return long;
    const id = ((await res.json()) as { id?: unknown }).id;
    return typeof id === "string" && /^[A-Za-z0-9_-]{1,32}$/.test(id) ? `${SHORT_HOST}/r/${id}` : long;
  } catch {
    return long;
  }
}
/**
 * レシピの URL をクリップボードへ (短い URL、だめなら長い URL)。Safari は await の後の writeText を断るので、押した瞬間に
 * ClipboardItem に Promise を渡して書く (無ければ・断られたら writeText)。ok = 書けた、short = 短い URL だった、tooLong = 短い URL を作れず長い URL が Discord などに貼れない長さ (recipe B4)
 */
export async function copyRecipeUrl(r: { name: string; tree: TreeDoc }): Promise<{ ok: boolean; short: boolean; tooLong: boolean }> {
  const url = treeShortUrl(r);
  void url.then((u) => simAct("copy", shortUrl(u) ? "short" : "long")); // シミュの操作の流れ (web/sim-trail)
  const done = (u: string): { ok: boolean; short: boolean; tooLong: boolean } => ({ ok: true, short: shortUrl(u), tooLong: longUrlTooLong(u) });
  try {
    if (typeof ClipboardItem === "undefined" || !navigator.clipboard?.write) throw new Error("no ClipboardItem");
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": url.then((u) => new Blob([u], { type: "text/plain" })) })]);
    return done(await url);
  } catch {
    const u = await url;
    return navigator.clipboard.writeText(u).then(() => done(u), () => ({ ok: false, short: false, tooLong: false }));
  }
}
/** 短い URL = 本番の /r/<id> か、dev 1440 の今の origin の /r/d-… (Y-70b) */
function shortUrl(u: string): boolean { return u.startsWith(`${SHORT_HOST}/r/`) || (import.meta.env.DEV && u.startsWith(`${location.origin}/r/`)); }
/** 短い URL を作れず、長い URL が Discord などに貼れない長さ (recipe B4。小さい木で回線が悪かっただけの時は今どおり黙って長い URL) */
export function longUrlTooLong(u: string): boolean { return !shortUrl(u) && u.length > LONG_URL_OK; }
/** recipe B4 の 1 行 (コピー・X)。出す長さ LONG_SAY_MS = 8 秒 (木の帯・レシピの一覧のページで同じ) */
export const LONG_SAY_MS = 8_000;
export const LONG_COPIED = (): string => tr("短い URL を作れなかったので、長い URL をコピーしました (Discord などには貼れない事があります)", "Couldn't make a short URL, so the long URL was copied (it may not paste into Discord and similar apps)");
export const LONG_NO_X = (): string => tr("短い URL を作れなかったので、X に出せませんでした", "Couldn't make a short URL, so this can't be posted to X");


/** 開発版だけ: 見本のレシピを保存したレシピに足す (dev-recipes。同じ名前があれば足さない。10-26 モンキー 7 の 23) */
/** 開発版の見本の名前 (「見本: …」「見本 2: …」「Sample: …」)。名前は開いた時の言語で入れ直す (U-83) */
const DEV_NAME = /^(見本|Sample)( \d+)?: /;
export async function seedDevRecipes(): Promise<void> {
  if (!DEV_BUILD || SIM_LOCKED) return;
  for (const r of DEV_RECIPES) {
    try {
      const p = (await unpackJson(r.code)) as Partial<PackedTree>;
      const t = p?.v === 2 ? migrateTreeDoc(p.t)?.doc : null;
      if (!t) continue;
      // 同じ名前・同じ中身ならそのまま。違えば前の見本 (「見本:」「見本 2:」… の名前) を全部消して入れ直す。人が別の名前で保存したレシピは触らない
      // (10-26 オーナー「一旦整理して」: 見本 1・2・3 が並んでいた)
      const name = tr(...r.name);
      const same = treeRecipes.value.find((x) => x.name === name);
      if (same && sameTree(same.tree, t)) continue;
      for (const x of treeRecipes.value.filter((y) => DEV_NAME.test(y.name))) removeTreeRecipe(x.id);
      addTreeRecipe(name, t);
    } catch { /* 読めない見本は足さない */ }
  }
}

/**
 * 開いたレシピの、今の作りに入っていない手 (スイッチの下の手。名前の一覧、無ければ空)。S-103b: 本番で開くとそこから先を組めず止まるので知らせる。
 * 今は無い (前のカタリストの「品質を n % まで」の手 catHand は本番に出た、R5)。スイッチの下の手が出来たら、保存の形 v1 は picks・前の形は箱の手を見てここに足す
 */
export function newerHands(_t: TreeDoc): string[] {
  return [];
}
/** 今開いたレシピの今の作りに無い手 (木の上のレシピの帯に出す。× で閉じる・保存しない、S-103b) */
export const sharedNewer = ref<string[]>([]);
export const closeNewer = (): void => { sharedNewer.value = []; };

/** 今の URL の # にレシピがあれば、そのレシピでシミュレーターを始める (同じ中身の保存したレシピがあればそれ、一覧へは足さない = S-100c) */
export async function openSharedRecipe(): Promise<void> {
  if (!location.hash.startsWith("#recipe=")) return;
  const m = /^#recipe=([A-Za-z0-9_-]+)$/.exec(location.hash);
  // 開いた後は URL から外す (読み直すたびに足されないように)。外すのと一緒に、前に開いていたレシピの戻り先も捨てる (外した後は resumeTree が #recipe= を見られず前のレシピを開いた、S-02)
  forgetResume();
  // (run F5、スイッチ sharedOpenWait) 読み終えて木が入るまで「読み込み中」。木の頁を白紙と見てベース選びへ移らない (URL の印を外した後に木の頁が開くと、白紙と見て移っていた)
  treeLoading.value = true;
  // (dailyBackSave) 印を外す時に履歴の番号 (history.state の edIdx、page.ts) を消さない。消すと、デイリーの順位から開いた木の戻るの窓で「保存せず進む」の行き先がずれた
  try { history.replaceState(flag("dailyBackSave") ? history.state : null, "", location.pathname + location.search); } catch { /* 外せなくても開く */ }
  // タップ 1 回で木まで: スマホは「完成形と全体図」の窓を開いて着く (PC は木のページがそのまま木。recipe B6、スイッチ recipeJump)
  const ok = !!m && (await openRecipeCode(m[1]!).catch(() => false));
  if (!ok) treeLoading.value = false; // 読めない時は外す (読めた時は木を組む方 openStepped が組み終えて外す)
  logRecord("tree_recipe_open", { ok });
  if (ok) setMapFold(false);
  // 読めない URL (1 字欠けた・使えない字が混ざった) は黙らず一言 (recipe B9)。シミュを止めている時は読まないだけなので出さない
  recipeOpenFailed.value = !ok && !SIM_LOCKED;
}

/** 貼った物からレシピの中身を取り出す (URL の全体でも、#recipe= の後ろだけでも。開発版・本番どちらの URL でも中身は同じ) */
const recipeCodeOf = (text: string): string | null => {
  const t = text.trim();
  const m = /#recipe=([A-Za-z0-9_-]+)/.exec(t) ?? /^([A-Za-z0-9_-]{20,})$/.exec(t);
  return m ? m[1]! : null;
};
/** 本番の短い URL (…/r/<id>) の id (Y-70b) */
const shortIdOf = (text: string): string | null => /\/r\/([A-Za-z0-9_-]{4,40})(?:[/?#]|$)/.exec(text.trim())?.[1] ?? null;
/**
 * 短い URL の中身を取る (Y-70b、オーナー 11-16「開くボタン押したら変換して開けるようにしてくれ」): 本番の /r/<id> の HTML の location.replace("/#recipe=…") から抜く。
 * 開発版 (vite serve) は開発サーバーの口 (scripts/vite-recipe-short.mjs) に ?raw=1 で本番の HTML をそのまま返してもらう。取れなければ null
 */
async function shortCodeOf(id: string): Promise<string | null> {
  try {
    const r = await fetch(`/r/${id}${import.meta.env.DEV ? "?raw=1" : ""}`);
    return r.ok ? (/location\.replace\("\/?#recipe=([A-Za-z0-9_-]+)"\)/.exec(await r.text())?.[1] ?? null) : null;
  } catch { return null; }
}

/**
 * レシピの中身 (縮めた物) を開く: 同じ中身の保存したレシピがあればそれを、無ければ保存していない木のままシミュレーターを始める (一覧へは足さない、S-100c)。
 * 読めない時は false (ベースを選ぶページの「URL を貼る欄」から呼ぶ。2026-10-21 オーナー「ここはレシピ URL 入力もしくは保存されてるレシピをプルダウン」)
 */
async function openRecipeCode(code: string): Promise<boolean> {
  if (SIM_LOCKED) return false;
  try {
    const p = (await unpackJson(code)) as Partial<PackedTree>;
    // ツリーのレシピ: 同じ中身の保存したレシピがあればそれ、無ければ保存していない木でクラフトの道を開く
    if (p && p.v === 2) {
      // 古い版の木は今の形へ読み替える (読めない箱は要確認の印で残す、tree-migrate)
      const t = migrateTreeDoc((p as PackedTree).t)?.doc;
      if (!t) return false;
      sharedNewer.value = newerHands(t);
      // (S-100c、オーナー 12-02「保存ボタンを押さない限り自動保存されない」) 共有のレシピは一覧へ足さずに開く (同じ中身が一覧にあればそれを開く)。
      // 開いた木は「保存していない」のまま = 離れる時は今どおり聞く (前は 15 個ある時 S-101b ② とデイリーの順位 D-50b2 だけ足さず、ほかは開いただけで一覧に足していた)
      const tr2 = treeRecipes.value.find((r) => sameTree(r.tree, t));
      if (!tr2) {
        setCurrentTreeRecipe(null);
        useTree().open(t, true);
        openTreePage();
        logRecord("tree_recipe_shared", t.picks ? { picks: t.picks.length } : { boxes: Object.keys(t.boxes).length });
        return true;
      }
      setCurrentTreeRecipe(tr2.id);
      useTree().open(tr2.tree, true);
      // 開いて見ただけなら離れる時に保存を聞かない (S-03c)
      markOpened(tr2.id);
      openTreePage();
      // 共有の形 (v1/v2) は打ち方だけで箱は開いた後に組み直すので、箱の数ではなく打ち方の数を残す (11-10: boxes はいつも 0 で「空の木」と読み違えた)。前の形の木は箱の数
      logRecord("tree_recipe_shared", t.picks ? { picks: t.picks.length } : { boxes: Object.keys(t.boxes).length });
      return true;
    }
    // 旧シミュレーターのレシピ (v 1) は工程ページを 10-22 に消したので開かない (クラフトのまま)
    return false;
  } catch { return false; }
}

/**
 * レシピの URL を貼る欄 (レシピのページ・ベースを選ぶページの「レシピから始める」・ツリーの上の帯): 貼ったら (か Enter・開く) 読み込む。
 * 文はページごとに替えられる。開けた時は欄を空にして onOpened
 */
export function useRecipeUrl(o: { notUrl?: [string, string]; unreadable?: [string, string]; onOpened?: () => void } = {}) {
  const url = ref("");
  const urlNote = ref("");
  async function openUrl(): Promise<void> {
    const id = recipeCodeOf(url.value) ? null : shortIdOf(url.value);
    const code = recipeCodeOf(url.value) ?? (id ? await shortCodeOf(id) : null);
    if (!code) { urlNote.value = url.value.trim() ? tr(...(o.notUrl ?? ["レシピの URL ではありません (#recipe= の付いた URL を貼る)", "Not a recipe URL (paste one with #recipe=)"])) : ""; return; }
    const ok = await openRecipeCode(code);
    urlNote.value = ok ? "" : tr(...(o.unreadable ?? RECIPE_UNREADABLE));
    if (ok) { url.value = ""; o.onOpened?.(); }
  }
  function onPaste(): void { void nextTick(() => { if (recipeCodeOf(url.value) || shortIdOf(url.value)) void openUrl(); }); }
  return { url, urlNote, openUrl, onPaste };
}
/** レシピの日時 (保存の既定の名前・一覧): 「月/日 時:分」、今年でなければ頭に年 */
export const fmtDate = (t: number): string => { const d = new Date(t); return `${d.getFullYear() === new Date().getFullYear() ? "" : `${d.getFullYear()}/`}${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`; };

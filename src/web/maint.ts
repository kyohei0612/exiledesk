/**
 * maint.ts — 止めるスイッチ (system.md Y-116・shared-ui.md U-37b・daily.md D-104) の読む物と止めの判定の 1 か所。
 * 合図 = 別サイト signal.exiledesk.com/maint.txt (返事の合図 reply.txt と同じ server/signal、Worker を通らない = Y-100 の取り物 0・Y-101)。行の形:
 *   1 行目 「メンテ 1 / メンテ 0」 = デイリー (前の版の画面もこの行だけ読む)
 *   「止める <字,…>」 = デイリーの外のページ (字と id は web-tabs.json の word と stop = Web の上のタブの一覧の正。チュートリアルは止めない。知らない字は飛ばす)
 *   「札 <id,…>」 = カレンシー (id は src/i18n/currency-hover-ja.json の鍵、例 削減のお告げ = omenofwhittling)
 *   「再開 18:00」 = 再開の目安 (任意、日本の時刻 H:MM)。あればメンテの画面に「再開は 18:00 頃の予定です」、無ければ「再開まで少しお待ちください」(D-104・U-37b)
 *   無い行・読めない行は開ける。ファイルが無い (404) 時は全部開ける。読めない (つながらない) 時は前の読みのまま (初めは開ける)。
 * 読む時: ページを開いた時・画面に戻った時 (visibilitychange)・人が押した時 (force-update.ts の押しの見張りに乗せる、U-35)。
 *   どれも前の読みから 1 分以上の時だけ (押していない間・裏のタブは読まない)。デイリーの画面は今までどおり 1 分おき (dailyMaint → pollMaint)。
 * 開発版 (DEV_BUILD) は合図を読まず、URL で見本を出す (写しを撮る用): ?maint = デイリー (前のまま)・?maint=sim,emu,daily,market,vaal,skins・?maintCards=omenofwhittling,…・?maintResume=18:00
 * 棚・手の札の鍵 (OmenofWhittling・chaos など) は currency-hover-ja.json の鍵と形が違うので、cardStopped が英語名を潰して照らす (currency-hover.ts と同じ潰し方)。
 * 書いた人: 下書きはサーバー管理人、入れたのはデザイン部長 (12-06、ブラック 264)。
 */
import { shallowRef } from "vue";
import { DEV_BUILD } from "./release-flags";
import { enOf } from "../state/for-share/craft-stage-shelf";
import type { StageItem } from "../services/craft-stage/engine";
import WEB_TABS from "./web-tabs.json";

/** web-tabs.json の stop (daily・emu・sim・market・vaal・skins …) */
export type MaintPage = string;
export interface MaintState { daily: boolean; pages: MaintPage[]; cards: string[]; /** 再開の目安 (H:MM、無ければ null) */ resume: string | null }
const OPEN: MaintState = { daily: false, pages: [], cards: [], resume: null };
/** maint.txt の字・URL の見本の id → stop (表 web-tabs.json から。デイリーの字は 1 行目の外では使わない) */
const PAGE_OF: Record<string, MaintPage> = Object.fromEntries(WEB_TABS.tabs.flatMap((t) => [[t.word, t.stop], [t.stop, t.stop]]));
const ID_RE = /^[a-z0-9]{2,60}$/;
/** 再開の時刻 (0:00〜23:59)。形が違えば無い扱い (目安を出さない) */
const TIME_RE = /^([01]?\d|2[0-3]):[0-5]\d$/;
// import.meta.env は node の台本 (_daily-roll-entry.ts の束ね) では無いので ?. で読む (v0.1.880 の出す前の比べで落ちた)
const SIGNAL_URL = ((import.meta.env?.VITE_SIGNAL as string | undefined) ?? "https://signal.exiledesk.com").replace(/\/$/, "");
const READ_GAP = 60_000;

/** maint.txt の文 → 止める物 (scripts/admin/switch.mjs の parseMaint と同じ読み。読めない行は飛ばす = 開ける側に倒す) */
export function parseMaint(text: string): MaintState {
  const lines = String(text ?? "").split(/\r?\n/).map((l) => l.trim());
  const out: MaintState = { daily: /^メンテ\s*1$/.test(lines[0] ?? ""), pages: [], cards: [], resume: null };
  for (const l of lines.slice(1)) {
    let m: RegExpExecArray | null;
    if ((m = /^止める\s+(.+)$/.exec(l))) out.pages = [...new Set(m[1]!.split(/[\s,、]+/).map((w) => PAGE_OF[w]).filter((p): p is MaintPage => !!p && p !== "daily"))];
    else if ((m = /^札\s+(.+)$/.exec(l))) out.cards = [...new Set(m[1]!.split(/[\s,]+/).filter((x) => ID_RE.test(x)))];
    else if ((m = /^再開\s+(\S+)$/.exec(l))) out.resume = TIME_RE.test(m[1]!) ? m[1]! : null;
  }
  return out;
}

/** 開発版の見本 (URL)。?maint だけ = デイリー、?maint=sim,emu,daily = 並べた物、?maintCards=id,… = 札 */
function fromUrl(): MaintState {
  if (typeof location === "undefined") return OPEN;
  const q = new URLSearchParams(location.search);
  const m = q.get("maint");
  const pages = m ? m.split(",").map((w) => PAGE_OF[w.trim()]).filter((p): p is MaintPage => !!p) : [];
  const cards = (q.get("maintCards") ?? "").split(",").map((x) => x.trim().toLowerCase()).filter((x) => ID_RE.test(x));
  const r = q.get("maintResume");
  return { daily: m === "" || pages.includes("daily"), pages: [...new Set(pages.filter((p) => p !== "daily"))], cards, resume: r && TIME_RE.test(r) ? r : null };
}

/** 今止めている物 */
export const maint = shallowRef<MaintState>(DEV_BUILD ? fromUrl() : OPEN);

let lastRead = -Infinity;
let reading = false;
/** 合図を 1 回読む (前の読みから 1 分以上の時だけ)。開発版は読まない */
export async function readMaint(): Promise<void> {
  if (DEV_BUILD || typeof fetch !== "function" || reading) return;
  if (Date.now() - lastRead < READ_GAP) return;
  reading = true;
  lastRead = Date.now();
  try {
    const r = await fetch(`${SIGNAL_URL}/maint.txt?t=${lastRead}`, { cache: "no-store", credentials: "omit" });
    if (r.status === 404) { maint.value = OPEN; return; }
    if (!r.ok) return; // 読めない時は前の読みのまま
    maint.value = parseMaint(await r.text());
  } catch { /* 読めない時は前の読みのまま (初めは開ける) */ } finally { reading = false; }
}
/** 秒ごとに呼ばれても 1 分おきにしか読まない (デイリーの画面、D-104) */
export function pollMaint(): void { void readMaint(); }

/** Web の入口で 1 回: 開いた時に読み、画面に戻った時に読む (押した時は force-update.ts の押しの見張りから readMaint) */
export function startMaint(): void {
  if (DEV_BUILD || typeof document === "undefined") return;
  void readMaint();
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") void readMaint(); });
}

/** そのページを止めているか (U-37b ①) */
export const pageStopped = (p: MaintPage): boolean => (p === "daily" ? maint.value.daily : maint.value.pages.includes(p));

/** 英語名を currency-hover-ja.json の鍵の形に潰す (currency-hover.ts の currencyHoverOf と同じ) */
const norm = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, "");
/**
 * 棚・手の札の鍵 (OmenofWhittling・chaos・desecrate_ancient など) が止めた札か (U-37b ②)。
 * 鍵そのものと、英語名 (enOf、骨は品の部位で名前が替わるので品を渡す) を潰した物の両方で照らす
 */
export function cardStopped(key: string | null | undefined, item: StageItem | null | undefined): boolean {
  const ids = maint.value.cards;
  if (!key || !ids.length) return false;
  return ids.includes(norm(key)) || ids.includes(norm(enOf(key, item ?? null)));
}
/** 止めた札の札の字 (U-37b ②) */
export const MAINT_WORD = ["メンテナンス中", "Under maintenance"] as const;

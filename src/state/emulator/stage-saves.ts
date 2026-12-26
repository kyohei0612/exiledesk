/**
 * stage-saves.ts — エミュのアイテムの保存 (M-15c。オーナー 12-26「アイテム保存ボタンつけたらいいね　保存の仕組みはシミュの保存と同じＵＩＵＸで」、要望 939d54db・オーナー 12-26「シミュと同じ感じで保存ボタンとか削除やらの同じような機構やれば？」)。
 * 保存するのはその時の品と工程 (手順 JSON を最後まで再生すると同じ品になる。乱数は手ごとに書いてある)。開くと品と工程がそのまま戻り、そこから打ち直せる。
 * 置き場は手元だけ (localStorage、サーバーへ送らない)。15 個まで (シミュのレシピ recipe A9 と同じ数)。作りかけの覚え (M-03、24 時間で忘れる) とは別で、消すまで残る。
 * 戻すのは views/craft-stage/use-stage-keep.ts の playBack (作りかけの覚えと同じ道)
 */
import { ref } from "vue";
import type { CraftStagePlan } from "../../services/craft-stage/contract";
import type { StartSpec } from "../../services/craft-stage/run-plan";
import type { Force } from "../../services/craft-stage/stage-core";
import { allMods, type StageItem } from "../../services/craft-stage/engine";

const KEY = "exiledesk.stage.saves.v1";
/** 保存できる数 (シミュのレシピと同じ 15 個) */
export const SAVE_CAP = 15;

/** 戻す形 (use-stage-keep の PlayBackSpec と同じ形) */
export interface SaveSpec {
  base: string;
  itemLevel: number;
  plan: CraftStagePlan | null;
  start?: StartSpec;
  mods?: Force[];
}
export interface StageSave {
  id: string;
  name: string;
  /** 保存した時 (ms) */
  at: number;
  spec: SaveSpec;
  /** 一覧で見分ける要約 (開かずに出す) */
  sum: { rarity: StageItem["rarity"]; mods: number; steps: number };
  /** 持っていた物と掛けていたお告げ (開いた時に持ち直す = 打ち直しがすぐできる) */
  hold?: { held: string | null; omens: string[] };
}

const okSave = (x: unknown): x is StageSave => {
  const r = x as Partial<StageSave> | null;
  return !!r && typeof r.id === "string" && typeof r.name === "string" && typeof r.at === "number"
    && !!r.spec && typeof r.spec.base === "string" && typeof r.spec.itemLevel === "number" && !!r.sum;
};

function read(): StageSave[] {
  try {
    const raw = localStorage.getItem(KEY);
    const l = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(l) ? l.filter(okSave) : [];
  } catch { return []; }
}

/** 保存した品 (新しい順に並べるのは見る側) */
export const stageSaves = ref<StageSave[]>(read());
/** この端末に書けなかった (枠が一杯など)。次に書けたら消える */
export const saveWriteFailed = ref(false);

function write(l: StageSave[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(l));
    stageSaves.value = l;
    saveWriteFailed.value = false;
    return true;
  } catch {
    saveWriteFailed.value = true;
    return false;
  }
}

/** 保存して id を返す。15 個ある時・書けなかった時は null (書く前に置き場を読み直す = 別のタブの分を消さない) */
export function addStageSave(name: string, spec: SaveSpec, item: StageItem, steps: number, hold?: StageSave["hold"]): string | null {
  const now = read();
  if (now.length >= SAVE_CAP) { stageSaves.value = now; return null; }
  // id は時刻 + 今ある数 (乱数は使わない。同じ時刻に 2 つ作っても数で分かれる)
  let id = `${Date.now().toString(36)}-${now.length}`;
  while (now.some((r) => r.id === id)) id += "b";
  const ok = write([...now, { id, name: name.trim(), at: Date.now(), spec, sum: { rarity: item.rarity, mods: allMods(item).length, steps }, ...(hold ? { hold } : {}) }]);
  return ok ? id : null;
}

export function removeStageSave(id: string): void {
  write(read().filter((r) => r.id !== id));
}

/**
 * 今の品が保存のどれから来たか (保存した直後・開いた直後の id)。同じ保存を開き直す時は確かめを出さない
 * (要望の人の回し方「保存 → カオスを打つ → 外れたら開いて打ち直す」を 2 タップで。ブラック 274 経由のオーナーの決め)
 */
export const cameFromSave = ref<string | null>(null);

/** 別のタブで書き換えた時に一覧を読み直す */
if (typeof window !== "undefined") addEventListener("storage", (e) => { if (e.key === KEY) stageSaves.value = read(); });

/** 一覧と既定の名前の日時:「月/日 時:分」、今年でなければ頭に年 (シミュのレシピの一覧と同じ書き方) */
export const saveDate = (t: number): string => {
  const d = new Date(t);
  return `${d.getFullYear() === new Date().getFullYear() ? "" : `${d.getFullYear()}/`}${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
};
